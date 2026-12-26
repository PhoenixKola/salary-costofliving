import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import xlsx from "xlsx";
import {
  extractCpi,
  extractHousing,
  extractWages,
  findLink,
  mergeHistory,
  periodOrder,
  spliceIndex
} from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(HERE, "..", "data");
const RAW_DIR = path.join(DATA_DIR, "raw");
const OUT_LATEST = path.join(DATA_DIR, "latest.json");
const HISTORY = path.join(DATA_DIR, "history.json");

// INSTAT renames its workbooks with each release, so links are discovered from
// the topic pages. The fallbacks are the last known good URLs.
const SOURCES = {
  cpi: {
    hub: "https://www.instat.gov.al/en/themes/prices/consumer-price-index/",
    pattern: /^tab-3-ick-coicop-ver2.*\.xlsx$/i,
    fallback: "https://www.instat.gov.al/media/45gobr53/tab-3-ick-coicop-ver2.xlsx",
    raw: "cpi-index.xlsx"
  },
  wages: {
    hub: "https://www.instat.gov.al/en/themes/labour-market-and-education/wages/",
    pattern: /^paga-tatime-.*\.xlsx$/i,
    fallback: "https://www.instat.gov.al/media/nnmcdq1f/paga-tatime-trm3_2023_trm3_2026.xlsx",
    raw: "wages.xlsx"
  }
};

const HOUSING_URL = "https://katrori.alkoliber.com/";
const HOUSING_MAX_AGE_DAYS = 7;

async function download(url, { retries = 3, timeoutMs = 30000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "User-Agent": "salary-costofliving-ingest/2.0" }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      console.warn(`Attempt ${attempt}/${retries} failed for ${url}: ${err.message}`);
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
}

async function loadRows(source) {
  let url = null;
  try {
    const html = (await download(source.hub)).toString("utf8");
    url = findLink(html, source.pattern, source.hub);
  } catch {
    // The hub page can be down while the file itself is still served.
  }
  if (!url) {
    console.warn(`No link matching ${source.pattern} on ${source.hub}; using fallback`);
    url = source.fallback;
  }
  const buf = await download(url);
  const wb = xlsx.read(buf, { type: "buffer" });
  const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true });
  return { url, buf, rows };
}

const last = (points) => points?.[points.length - 1] ?? null;

async function main() {
  const history = JSON.parse(fs.readFileSync(HISTORY, "utf8"));
  const previous = fs.existsSync(OUT_LATEST) ? JSON.parse(fs.readFileSync(OUT_LATEST, "utf8")) : null;
  const previousSeries = new Map((previous?.series ?? []).map((s) => [s.id, s]));

  const series = new Map(previousSeries);
  const files = { ...previous?.sources?.files };
  const raw = [];
  const failures = [];

  const put = (id, freq, unit, points) => {
    const before = last(previousSeries.get(id)?.points);
    if (before && periodOrder(last(points).t) < periodOrder(before.t)) {
      throw new Error(`${id} would go back from ${before.t} to ${last(points).t}`);
    }
    series.set(id, { id, freq, unit, points });
  };

  const [cpi, wages] = await Promise.allSettled([loadRows(SOURCES.cpi), loadRows(SOURCES.wages)]);

  try {
    if (cpi.status === "rejected") throw cpi.reason;
    const parsed = extractCpi(cpi.value.rows);
    put("CPI_TOTAL_INDEX", "monthly", "index", spliceIndex(history.cpi2020, parsed.total));
    for (const [code, points] of Object.entries(parsed)) {
      if (code !== "total") put(`CPI_DIV_${code}`, "monthly", "index", points);
    }
    files.cpiIndex = cpi.value.url;
    raw.push([SOURCES.cpi.raw, cpi.value.buf]);
  } catch (e) {
    failures.push(`CPI: ${e.message}`);
  }

  try {
    if (wages.status === "rejected") throw wages.reason;
    const parsed = extractWages(wages.value.rows);
    put("WAGE_AVG_GROSS_ALL", "quarterly", "ALL/month", mergeHistory(history.wageAvg, parsed.average));
    if (parsed.median) put("WAGE_MEDIAN_GROSS_ALL", "quarterly", "ALL/month", parsed.median);
    if (parsed.minimum) put("WAGE_MIN_GROSS_ALL", "quarterly", "ALL/month", parsed.minimum);
    if (parsed.public) put("WAGE_PUBLIC_GROSS_ALL", "quarterly", "ALL/month", parsed.public);
    if (parsed.private) put("WAGE_PRIVATE_GROSS_ALL", "quarterly", "ALL/month", parsed.private);
    files.wages = wages.value.url;
    raw.push([SOURCES.wages.raw, wages.value.buf]);
  } catch (e) {
    failures.push(`Wages: ${e.message}`);
  }

  let housing = previous?.housing ?? null;
  const housingAge = housing ? (Date.now() - Date.parse(housing.asOf)) / 86400000 : Infinity;
  if (housingAge >= HOUSING_MAX_AGE_DAYS) {
    try {
      housing = {
        source: "Katrori",
        url: HOUSING_URL,
        license: "CC BY 4.0",
        ...extractHousing((await download(HOUSING_URL)).toString("utf8"))
      };
    } catch (e) {
      failures.push(`Housing: ${e.message}`);
    }
  }

  const nextSeries = [...series.values()];
  const fingerprint = (s, h) => JSON.stringify([s, h ?? null]);
  if (fingerprint(nextSeries, housing) === fingerprint(previous?.series, previous?.housing)) {
    console.log("No new figures.");
  } else {
    fs.mkdirSync(RAW_DIR, { recursive: true });
    for (const [name, buf] of raw) fs.writeFileSync(path.join(RAW_DIR, name), buf);
    const payload = {
      generatedAt: new Date().toISOString(),
      sources: { hubs: { cpi: SOURCES.cpi.hub, wages: SOURCES.wages.hub }, files },
      latest: {
        cpiIndex: last(series.get("CPI_TOTAL_INDEX")?.points),
        wageAvg: last(series.get("WAGE_AVG_GROSS_ALL")?.points)
      },
      series: nextSeries,
      housing
    };
    fs.writeFileSync(OUT_LATEST, JSON.stringify(payload));
    console.log(`Wrote ${nextSeries.length} series.`, payload.latest);
  }

  if (failures.length) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  }
}

await main();
