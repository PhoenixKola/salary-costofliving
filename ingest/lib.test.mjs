import assert from "node:assert/strict";
import test from "node:test";
import { extractCpi, extractHousing, extractWages, findLink, mergeHistory, spliceIndex } from "./lib.mjs";

const months = ["01-25", "02-25", "03-25", "04-25"];
const quarters = ["III/25", "IV/25", "I/26", "II/26"];

test("reads the total and top-level divisions, ignoring weights and subgroups", () => {
  const cpi = extractCpi([
    ["title"],
    ["COICOP Version 2", "Grupet", "Peshat", ...months.map((m) => ` ${m}`)],
    ["000000", "Gjithsej", 100, 1, 2, 3, 4],
    ["01.", "Ushqime", 34, 5, 6, 7, 8],
    ["01.1.", "Ushqime", 31, 9, 9, 9, 9],
    ["13", "Kujdes", 5, "1,5", 2, 3, ""]
  ]);
  assert.deepEqual(Object.keys(cpi).sort(), ["01", "13", "total"]);
  assert.deepEqual(cpi.total[0], { t: "01-25", v: 1 });
  assert.deepEqual(cpi["13"].map((p) => p.v), [1.5, 2, 3]);
});

test("tells the wage rows apart", () => {
  const w = extractWages([
    ["Përshkrimi", ...quarters],
    ["Paga mesatare mujore bruto për një të punësuar me pagë ", 1, 2, 3, 4],
    ["Paga mesatare mujore bruto ... në sektorin shtetëror", 5, 5, 5, 5],
    ["Paga mesatare mujore bruto ... në sektorin privat", 6, 6, 6, 6],
    ["Mediana e pagës mujore bruto", 7, 7, 7, 7],
    ["Paga minimale e miratuar", 8, 8, 8, 8]
  ]);
  assert.deepEqual(
    [w.average[0].v, w.public[0].v, w.private[0].v, w.median[0].v, w.minimum[0].v],
    [1, 5, 6, 7, 8]
  );
});

test("splices an index with another base without a jump", () => {
  const out = spliceIndex(
    [{ t: "11-24", v: 50 }, { t: "12-24", v: 60 }],
    [{ t: "12-24", v: 120 }, { t: "01-25", v: 121 }]
  );
  assert.deepEqual(out, [{ t: "11-24", v: 100 }, { t: "12-24", v: 120 }, { t: "01-25", v: 121 }]);
});

test("current values win over history and quarters sort by date", () => {
  const out = mergeHistory(
    [{ t: "IV/22", v: 1 }, { t: "I/23", v: 2 }],
    [{ t: "I/23", v: 3 }, { t: "II/23", v: 4 }]
  );
  assert.deepEqual(out.map((p) => p.v), [1, 3, 4]);
});

test("finds a workbook by file name", () => {
  const html = '<a href="/media/a/tab-3.xlsx"><a href="/media/b/tab-3-ick-coicop-ver2.xlsx">';
  assert.equal(findLink(html, /^tab-3-ick/, "https://x.al/en/"), "https://x.al/media/b/tab-3-ick-coicop-ver2.xlsx");
});

test("reads housing medians and drops thin samples", () => {
  const row = (id, name, sale, n, rent) =>
    `<tr><td><a href="/${id}/">${name}</a></td><td>${sale}<!-- --> €</td><td>${n}</td><td>${rent}</td><td>9</td></tr>`;
  const zone = (id, s, ns, nr) =>
    `{\\"n\\":\\"${id}\\",\\"u\\":\\"/tirane/${id}/\\",\\"la\\":1,\\"lo\\":2,\\"s\\":${s},\\"r\\":8.64,\\"y\\":0.1,\\"ns\\":${ns},\\"nr\\":${nr}}`;
  const h = extractHousing(
    `"dateModified":"2026-12-16T09:59:05+00:00" me kursin <!-- -->89,32<!-- --> lekë = 1 €
     <table><thead><tr><th>Qyteti</th></tr></thead><tbody>${[
       row("tirane", "Tiranë", "1.904", 6930, "8,7 €"),
       row("a", "A", "900", 50, "–"),
       row("b", "B", "900", 50, "–"),
       row("c", "C", "900", 50, "–"),
       row("d", "D", "900", 50, "–"),
       row("thin", "Thin", "967", 16, "–")
     ].join("")}</tbody></table>${zone("x", 1000.4, 30, 2)}${zone("y", 3974.97, 46, 109)}${zone("z", 5000, 3, 9)}`
  );
  assert.equal(h.eurAll, 89.32);
  assert.equal(h.cities.length, 5);
  assert.deepEqual(h.cities[0], { id: "tirane", name: "Tiranë", sale: 1904, rent: 8.7, n: 6930 });
  assert.deepEqual(h.zones, [
    { id: "y", name: "y", sale: 3975, rent: 8.6, n: 46 },
    { id: "x", name: "x", sale: 1000, rent: null, n: 30 }
  ]);
});
