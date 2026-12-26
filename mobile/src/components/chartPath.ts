export type XY = { x: number; y: number };

/**
 * Smooth line that never overshoots its points (monotone cubic, as in d3's
 * curveMonotoneX), so the drawn curve can't show values that never happened.
 */
export function smoothPath(p: XY[]): string {
  if (p.length < 2) return "";
  const slope: number[] = [];
  for (let i = 0; i < p.length - 1; i++) slope.push((p[i + 1].y - p[i].y) / (p[i + 1].x - p[i].x));
  const tangent = p.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === p.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${p[0].x} ${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const h = (p[i + 1].x - p[i].x) / 3;
    d += `C${p[i].x + h} ${p[i].y + tangent[i] * h} ${p[i + 1].x - h} ${p[i + 1].y - tangent[i + 1] * h} ${p[i + 1].x} ${p[i + 1].y}`;
  }
  return d;
}

/** Three to six round gridline values covering min and max. */
export function niceTicks(min: number, max: number): number[] {
  const span = max - min || Math.abs(max) || 1;
  const rough = span / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? rough;
  const ticks: number[] = [];
  for (let i = Math.floor(min / step + 1e-9); i <= Math.ceil(max / step - 1e-9); i++) ticks.push(i * step);
  return ticks;
}
