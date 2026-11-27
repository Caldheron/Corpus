// Poids : moyenne mobile sur 3 pesées (pesée hebdomadaire)
export function lisse(entries) {
  const l = [...entries].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  return l.map((e, i) => { const w = l.slice(Math.max(0, i - 2), i + 1); return { d: e.d, kg: e.kg, lisse: w.reduce((t, x) => t + x.kg, 0) / w.length }; });
}
