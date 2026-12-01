// Gera src/data/taco.json a partir dos dados da TACO (NEPA/UNICAMP, 4ª ed.) com as
// medidas caseiras da POF 2008-2009 (IBGE), no formato extraído do pacote npm
// `taco-br-mcp` (que por sua vez usa https://github.com/brolesi/taco).
// Uso: node scripts/build-taco.mjs caminho/taco-raw.json
// Entrada: { foods: [...], household: { foods: [{ taco_id, measures: [{ measure, grams }] }] } }
import { readFileSync, writeFileSync } from 'node:fs';

const raw = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0); // traço / vazio = 0

const PREFERRED = ['unidade', 'fatia', 'filé', 'file', 'bife', 'pedaço', 'posta', 'concha', 'copo', 'xícara', 'colher de servir', 'colher de arroz', 'escumadeira', 'pegador', 'colher de sopa'];
const measuresById = new Map();
for (const h of raw.household.foods) {
  const seen = new Set();
  const list = [];
  for (const m of h.measures) {
    const label = m.measure.trim();
    if (!m.grams || seen.has(label)) continue;
    seen.add(label);
    list.push([label, Math.round(m.grams * 10) / 10]);
  }
  const rank = (l) => {
    const i = PREFERRED.findIndex((p) => l.toLowerCase().includes(p));
    return i < 0 ? 99 : i;
  };
  list.sort((a, b) => rank(a[0]) - rank(b[0]));
  measuresById.set(h.taco_id, list.slice(0, 5));
}

const categories = [];
const out = [];
for (const f of raw.foods) {
  const n = f.nutrients;
  let kcal = n.energy_kcal;
  const p = num(n.protein_g), c = num(n.carbohydrate_g), g = num(n.lipids_g);
  if (typeof kcal !== 'number') {
    if (!p && !c && !g) continue;
    kcal = Math.round(p * 4 + c * 4 + g * 9);
  }
  let ci = categories.indexOf(f.category);
  if (ci < 0) ci = categories.push(f.category) - 1;
  const row = [f.id, f.name, Math.round(kcal), p, c, g, num(n.dietary_fiber_g), ci];
  const m = measuresById.get(f.id);
  if (m?.length) row.push(m);
  out.push(row);
}
writeFileSync(
  new URL('../src/data/taco.json', import.meta.url),
  JSON.stringify({
    source: 'TACO 4ª ed. (NEPA/UNICAMP, 2011); medidas caseiras: POF 2008-2009 (IBGE)',
    fields: ['id', 'nome', 'kcal', 'proteina', 'carboidrato', 'gordura', 'fibra', 'categoria', 'medidas'],
    categories,
    foods: out,
  }),
);
console.log(`${out.length} alimentos, ${out.filter((r) => r[8]).length} com medidas caseiras`);
