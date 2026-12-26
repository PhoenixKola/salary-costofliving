export function norm(s) {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export const isMonthLabel = (s) => /^\d{2}-\d{2}$/.test(String(s ?? "").trim());
export const isQuarterLabel = (s) => /^(I{1,3}|IV)\/\d{2}$/.test(String(s ?? "").trim());

const QUARTER = { I: 1, II: 2, III: 3, IV: 4 };

/** Sortable month number for "MM-YY" and "Q/YY" labels. */
export function periodOrder(t) {
  if (isMonthLabel(t)) {
    const [m, y] = t.split("-").map(Number);
    return y * 12 + m;
  }
  const [q, y] = t.split("/");
  return Number(y) * 12 + QUARTER[q] * 3;
}

const round = (v) => Math.round(v * 1e4) / 1e4;

function toNumber(v) {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim().replace(",", ".");
  return s === "" ? NaN : Number(s);
}

function headerRow(rows, isLabel) {
  const h = rows.findIndex((row) => (row ?? []).filter(isLabel).length >= 4);
  if (h === -1) throw new Error("header row with period labels not found");
  const cols = [];
  rows[h].forEach((cell, i) => {
    if (isLabel(cell)) cols.push({ i, t: String(cell).trim() });
  });
  return { h, cols };
}

function readPoints(row, cols) {
  return cols
    .map(({ i, t }) => ({ t, v: toNumber(row[i]) }))
    .filter((p) => Number.isFinite(p.v))
    .map((p) => ({ t: p.t, v: round(p.v) }));
}

/** All-items index plus the 13 top-level COICOP v2 divisions. */
export function extractCpi(rows) {
  const { h, cols } = headerRow(rows, isMonthLabel);
  const out = {};
  for (const row of rows.slice(h + 1)) {
    const code = String(row?.[0] ?? "").trim();
    if (code === "000000") out.total = readPoints(row, cols);
    const division = code.match(/^(0[1-9]|1[0-3])\.?$/);
    if (division) out[division[1]] = readPoints(row, cols);
  }
  if (!out.total?.length) throw new Error("CPI total row not found");
  return out;
}

export function extractWages(rows) {
  const { h, cols } = headerRow(rows, isQuarterLabel);
  const out = {};
  for (const row of rows.slice(h + 1)) {
    const label = norm(row?.[0]);
    let key = null;
    if (label.startsWith("mediana e pages")) key = "median";
    else if (label.startsWith("paga minimale")) key = "minimum";
    else if (label.startsWith("paga mesatare mujore bruto")) {
      if (label.includes("shteteror")) key = "public";
      else if (label.includes("privat")) key = "private";
      else key = "average";
    }
    if (key) out[key] = readPoints(row, cols);
  }
  if (!out.average?.length) throw new Error("average wage row not found");
  return out;
}

/** Extends `current` backwards with older points; current values win. */
export function mergeHistory(history, current) {
  const byPeriod = new Map(history.map((p) => [p.t, p.v]));
  for (const p of current) byPeriod.set(p.t, p.v);
  return [...byPeriod]
    .map(([t, v]) => ({ t, v }))
    .sort((a, b) => periodOrder(a.t) - periodOrder(b.t));
}

/** Rescales `old` onto the base of `current` using every shared period. */
export function spliceIndex(old, current) {
  const cur = new Map(current.map((p) => [p.t, p.v]));
  const shared = old.filter((p) => cur.has(p.t));
  if (!shared.length) throw new Error("index series do not overlap");
  const sum = (list, get) => list.reduce((a, p) => a + get(p), 0);
  const factor = sum(shared, (p) => cur.get(p.t)) / sum(shared, (p) => p.v);
  return mergeHistory(
    old.map((p) => ({ t: p.t, v: round(p.v * factor) })),
    current
  );
}

/** First workbook link on an INSTAT page whose file name matches. */
export function findLink(html, pattern, base) {
  for (const m of html.matchAll(/href="([^"]+\.xlsx?)"/gi)) {
    const href = m[1].replace(/&amp;/g, "&");
    if (pattern.test(href.split("/").pop())) return new URL(href, base).href;
  }
  return null;
}

const MIN_LISTINGS = 20;

const cellText = (html) =>
  html.replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();

/** "1.904 €" -> 1904, "8,7 €" -> 8.7, "–" -> null */
function euro(text) {
  const m = text.match(/^([\d.]+(?:,\d+)?)\s*€?$/);
  return m ? Number(m[1].replace(/\./g, "").replace(",", ".")) : null;
}

/** Median asking prices per m² from the Katrori report (CC BY 4.0). */
export function extractHousing(html) {
  const asOf = html.match(/"dateModified":"(\d{4}-\d{2}-\d{2})/)?.[1];
  const rateText = html.replace(/<!--.*?-->/g, "").match(/kursin\s+(\d+,\d+)\s+lek/)?.[1];
  if (!asOf || !rateText) throw new Error("report date or exchange rate not found");

  const table = html.match(/<table><thead><tr><th>Qyteti<\/th>[\s\S]*?<\/table>/)?.[0] ?? "";
  const cities = [];
  for (const [, row] of table.matchAll(/<tr>(<td>[\s\S]*?)<\/tr>/g)) {
    const id = row.match(/href="\/([^/"]+)\/"/)?.[1];
    const cells = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map((m) => cellText(m[1]));
    const sale = euro(cells[1] ?? "");
    if (id && sale && Number(cells[2]) >= MIN_LISTINGS) {
      cities.push({ id, name: cells[0], sale, rent: euro(cells[3] ?? ""), n: Number(cells[2]) });
    }
  }
  if (cities.length < 5) throw new Error(`only ${cities.length} housing cities parsed`);

  const zones = [];
  const zoneRe =
    /\{"n":"([^"]+)","u":"\/tirane\/([^/"]+)\/","la":[^,]+,"lo":[^,]+,"s":([^,]+),"r":([^,]+),"y":[^,]+,"ns":(\d+),"nr":(\d+)/g;
  for (const [, name, id, s, r, ns, nr] of html.replace(/\\"/g, '"').matchAll(zoneRe)) {
    if (s === "null" || Number(ns) < MIN_LISTINGS) continue;
    const rent = r !== "null" && Number(nr) >= 5 ? Math.round(Number(r) * 10) / 10 : null;
    zones.push({ id, name, sale: Math.round(Number(s)), rent, n: Number(ns) });
  }
  zones.sort((a, b) => b.sale - a.sale);

  return { asOf, eurAll: Number(rateText.replace(",", ".")), cities, zones };
}
