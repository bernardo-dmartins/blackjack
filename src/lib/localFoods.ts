import tacoData from '@/data/taco.json';
import type { DietRestriction, Food } from './types';

/**
 * Base local de alimentos comuns no Brasil (valores por 100 g, aproximados a partir
 * da Tabela TACO/UNICAMP e USDA). Funciona offline e é usada junto com a API do
 * Open Food Facts.
 *
 * Formato: [nome, kcal, proteína, carboidrato, gordura, fibra, porção (g), descrição da porção, tags]
 */
type Row = [string, number, number, number, number, number, number, string, string[]];

const ROWS: Row[] = [
  // Carboidratos / grãos
  ['Arroz branco cozido', 128, 2.5, 28.1, 0.2, 1.6, 100, '4 colheres de sopa', ['carbo']],
  ['Arroz integral cozido', 124, 2.6, 25.8, 1.0, 2.7, 100, '4 colheres de sopa', ['carbo']],
  ['Feijão carioca cozido', 76, 4.8, 13.6, 0.5, 8.5, 86, '1 concha', ['carbo', 'leguminosa']],
  ['Feijão preto cozido', 77, 4.5, 14.0, 0.5, 8.4, 86, '1 concha', ['carbo', 'leguminosa']],
  ['Lentilha cozida', 93, 6.3, 16.3, 0.5, 7.9, 86, '1 concha', ['carbo', 'leguminosa', 'proteina_vegetal']],
  ['Grão-de-bico cozido', 164, 8.9, 27.4, 2.6, 7.6, 80, '4 colheres de sopa', ['carbo', 'leguminosa', 'proteina_vegetal']],
  ['Quinoa cozida', 120, 4.4, 21.3, 1.9, 2.8, 80, '4 colheres de sopa', ['carbo']],
  ['Batata inglesa cozida', 52, 1.2, 11.9, 0.1, 1.3, 140, '1 unidade média', ['carbo']],
  ['Batata-doce cozida', 77, 0.6, 18.4, 0.1, 2.2, 150, '1 unidade média', ['carbo']],
  ['Mandioca (aipim) cozida', 125, 0.6, 30.1, 0.3, 1.6, 100, '2 pedaços', ['carbo']],
  ['Macarrão cozido', 157, 5.8, 30.9, 0.9, 1.8, 140, '1 pegador', ['carbo', 'gluten']],
  ['Cuscuz de milho cozido', 113, 2.2, 25.3, 0.7, 2.1, 120, '1 fatia média', ['carbo']],
  ['Milho verde cozido', 96, 3.4, 21.0, 1.5, 2.4, 80, '4 colheres de sopa', ['carbo']],
  ['Pão francês', 300, 8.0, 58.6, 3.1, 2.3, 50, '1 unidade', ['carbo', 'gluten']],
  ['Pão de forma integral', 253, 9.4, 49.9, 3.7, 6.9, 50, '2 fatias', ['carbo', 'gluten']],
  ['Pão de queijo', 363, 5.1, 34.2, 24.6, 0.6, 40, '2 unidades pequenas', ['carbo', 'laticinio', 'ovo']],
  ['Tapioca (goma hidratada)', 240, 0.2, 59.5, 0.1, 0.4, 60, '1 tapioca média', ['carbo']],
  ['Aveia em flocos', 394, 13.9, 66.6, 8.5, 9.1, 30, '3 colheres de sopa', ['carbo', 'gluten']],
  ['Granola', 420, 10.0, 65.0, 13.0, 7.0, 40, '4 colheres de sopa', ['carbo', 'gluten']],
  ['Farofa pronta', 406, 2.1, 80.3, 9.1, 7.8, 20, '2 colheres de sopa', ['carbo']],

  // Proteínas animais
  ['Peito de frango grelhado', 159, 32.0, 0, 2.5, 0, 120, '1 filé médio', ['proteina', 'carne']],
  ['Coxa de frango assada (sem pele)', 192, 28.0, 0, 8.5, 0, 100, '1 coxa', ['proteina', 'carne']],
  ['Patinho bovino grelhado', 219, 35.9, 0, 7.3, 0, 120, '1 bife médio', ['proteina', 'carne']],
  ['Alcatra grelhada', 241, 31.9, 0, 11.6, 0, 120, '1 bife médio', ['proteina', 'carne']],
  ['Carne moída refogada', 212, 26.7, 0, 10.9, 0, 100, '4 colheres de sopa', ['proteina', 'carne']],
  ['Contrafilé grelhado', 278, 32.4, 0, 15.5, 0, 120, '1 bife médio', ['proteina', 'carne']],
  ['Picanha assada', 289, 26.4, 0, 19.5, 0, 120, '2 fatias', ['proteina', 'carne']],
  ['Lombo suíno assado', 210, 35.7, 0, 6.4, 0, 100, '2 fatias', ['proteina', 'carne']],
  ['Tilápia grelhada', 128, 26.2, 0, 2.7, 0, 120, '1 filé', ['proteina', 'carne', 'peixe']],
  ['Salmão grelhado', 206, 22.1, 0, 12.4, 0, 120, '1 posta', ['proteina', 'carne', 'peixe']],
  ['Atum em lata (em água)', 116, 25.5, 0, 0.8, 0, 120, '1 lata drenada', ['proteina', 'carne', 'peixe']],
  ['Sardinha em lata (óleo, drenada)', 208, 24.6, 0, 11.5, 0, 84, '1 lata drenada', ['proteina', 'carne', 'peixe']],
  ['Peito de peru defumado', 103, 17.0, 3.0, 2.5, 0, 30, '3 fatias', ['proteina', 'carne']],
  ['Presunto cozido', 94, 14.3, 2.1, 2.7, 0, 30, '2 fatias', ['proteina', 'carne']],
  ['Ovo cozido', 146, 13.3, 0.6, 9.5, 0, 50, '1 unidade', ['proteina', 'ovo']],
  ['Ovo frito', 240, 15.6, 1.2, 18.6, 0, 50, '1 unidade', ['proteina', 'ovo']],
  ['Clara de ovo', 52, 10.9, 0.7, 0.2, 0, 33, '1 clara', ['proteina', 'ovo']],

  // Laticínios
  ['Leite integral', 61, 3.2, 4.7, 3.3, 0, 200, '1 copo (200 ml)', ['laticinio']],
  ['Leite desnatado', 35, 3.4, 5.0, 0.1, 0, 200, '1 copo (200 ml)', ['laticinio']],
  ['Iogurte natural integral', 51, 4.1, 1.9, 3.0, 0, 170, '1 pote', ['laticinio']],
  ['Iogurte grego natural', 97, 9.0, 3.9, 5.0, 0, 100, '1 pote', ['laticinio', 'proteina']],
  ['Queijo minas frescal', 264, 17.4, 3.2, 20.2, 0, 30, '1 fatia', ['laticinio', 'proteina']],
  ['Queijo muçarela', 330, 22.6, 3.0, 25.2, 0, 30, '2 fatias', ['laticinio', 'proteina']],
  ['Queijo cottage', 98, 11.1, 3.4, 4.3, 0, 50, '2 colheres de sopa', ['laticinio', 'proteina']],
  ['Requeijão cremoso', 257, 9.6, 2.4, 23.4, 0, 30, '1 colher de sopa', ['laticinio']],
  ['Whey protein concentrado', 400, 78.0, 8.0, 6.0, 0, 30, '1 scoop', ['proteina', 'laticinio', 'suplemento']],
  ['Barra de proteína', 340, 33.0, 33.0, 12.0, 6.0, 60, '1 barra', ['proteina', 'laticinio', 'suplemento']],

  // Proteínas vegetais
  ['Tofu', 76, 8.1, 1.9, 4.8, 0.3, 100, '1 fatia grossa', ['proteina', 'proteina_vegetal']],
  ['Proteína de soja texturizada (hidratada)', 110, 16.0, 9.0, 0.6, 5.0, 100, '4 colheres de sopa', ['proteina', 'proteina_vegetal']],

  // Gorduras / oleaginosas
  ['Pasta de amendoim integral', 588, 25.0, 20.0, 50.0, 6.0, 15, '1 colher de sopa', ['gordura', 'proteina_vegetal']],
  ['Amendoim torrado', 606, 22.5, 18.7, 54.0, 7.8, 30, '1 punhado', ['gordura', 'proteina_vegetal']],
  ['Castanha-do-pará', 643, 14.5, 15.1, 63.5, 7.9, 10, '2 unidades', ['gordura']],
  ['Castanha de caju', 570, 18.5, 29.1, 46.3, 3.7, 20, '1 punhado pequeno', ['gordura']],
  ['Azeite de oliva', 884, 0, 0, 100, 0, 8, '1 colher de sobremesa', ['gordura']],
  ['Manteiga', 726, 0.4, 0.1, 82.4, 0, 10, '1 ponta de faca', ['gordura', 'laticinio']],
  ['Abacate', 96, 1.2, 6.0, 8.4, 6.3, 100, '2 colheres de sopa cheias', ['gordura', 'fruta']],

  // Frutas
  ['Banana prata', 98, 1.3, 26.0, 0.1, 2.0, 70, '1 unidade', ['fruta', 'carbo']],
  ['Maçã', 56, 0.3, 15.2, 0, 1.3, 130, '1 unidade média', ['fruta']],
  ['Mamão papaia', 40, 0.5, 10.4, 0.1, 1.0, 150, '1/2 unidade', ['fruta']],
  ['Laranja pera', 37, 1.0, 8.9, 0.1, 0.8, 140, '1 unidade', ['fruta']],
  ['Morango', 30, 0.9, 6.8, 0.3, 1.7, 100, '10 unidades', ['fruta']],
  ['Uva', 53, 0.7, 13.6, 0.2, 0.9, 100, '1 cacho pequeno', ['fruta']],
  ['Manga', 72, 0.4, 19.4, 0.2, 1.6, 140, '1 unidade pequena', ['fruta']],
  ['Melancia', 33, 0.9, 8.1, 0, 0.1, 200, '1 fatia', ['fruta']],
  ['Açaí (polpa sem açúcar)', 58, 0.8, 6.2, 3.9, 2.6, 100, '1 pacote de polpa', ['fruta']],

  // Vegetais
  ['Brócolis cozido', 25, 2.1, 4.4, 0.5, 3.4, 60, '3 ramos', ['vegetal']],
  ['Alface', 11, 1.3, 1.7, 0.2, 1.8, 40, '1 prato raso', ['vegetal']],
  ['Tomate', 15, 1.1, 3.1, 0.2, 1.2, 80, '1/2 unidade', ['vegetal']],
  ['Cenoura crua', 34, 1.3, 7.7, 0.2, 3.2, 50, '1/2 unidade', ['vegetal']],
  ['Abobrinha cozida', 15, 1.1, 3.0, 0.2, 1.6, 80, '4 colheres de sopa', ['vegetal']],
  ['Pepino', 10, 0.9, 2.0, 0, 1.1, 60, '1/2 unidade', ['vegetal']],
  ['Couve refogada', 90, 1.7, 8.7, 6.6, 5.7, 40, '2 colheres de sopa', ['vegetal']],

  // Pratos e outros
  ['Feijoada', 117, 8.7, 11.6, 6.5, 5.1, 225, '1 concha cheia', ['carne', 'leguminosa', 'prato']],
  ['Pizza de muçarela', 263, 11.0, 30.0, 11.0, 2.0, 110, '1 fatia', ['gluten', 'laticinio', 'prato']],
  ['Hambúrguer (lanche completo)', 250, 13.0, 24.0, 11.0, 1.5, 200, '1 lanche', ['gluten', 'carne', 'laticinio', 'prato']],
  ['Batata frita', 312, 3.4, 41.0, 15.0, 3.8, 100, '1 porção pequena', ['carbo', 'fritura']],
  ['Chocolate ao leite', 540, 7.2, 59.6, 30.3, 2.2, 25, '1 barrinha', ['doce', 'laticinio']],
  ['Mel', 309, 0.4, 84.0, 0, 0, 15, '1 colher de sopa', ['doce', 'mel']],
  ['Açúcar', 387, 0, 99.5, 0, 0, 5, '1 colher de chá', ['doce']],

  // Bebidas
  ['Café coado sem açúcar', 2, 0.1, 0.3, 0, 0, 100, '1 xícara', ['bebida']],
  ['Suco de laranja natural', 33, 0.7, 7.6, 0.1, 0, 200, '1 copo', ['bebida', 'fruta']],
  ['Leite de amêndoas sem açúcar', 15, 0.4, 0.6, 1.2, 0.2, 200, '1 copo', ['bebida']],
  ['Refrigerante cola', 42, 0, 10.6, 0, 0, 350, '1 lata', ['bebida', 'doce']],
  ['Cerveja pilsen', 41, 0.5, 3.6, 0, 0, 350, '1 lata', ['bebida', 'gluten', 'alcool']],
];

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

export const LOCAL_FOODS: Food[] = ROWS.map(
  ([name, kcal, protein, carbs, fat, fiber, servingG, servingLabel, tags]) => ({
    id: `local:${slug(name)}`,
    name,
    source: 'local',
    per100g: { kcal, protein, carbs, fat, fiber },
    servingG,
    servingLabel,
    tags,
  }),
);

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[,()/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// Tabela TACO completa (NEPA/UNICAMP, 4ª ed.) com medidas caseiras da POF/IBGE.
// Gerada por scripts/build-taco.mjs.
// ---------------------------------------------------------------------------
type TacoRow = [number, string, number, number, number, number, number, number, [string, number][]?];
const TACO = tacoData as unknown as { categories: string[]; foods: TacoRow[] };

const has = (name: string, re: RegExp) => re.test(normalize(name));

function tacoTags(name: string, category: string): string[] {
  const t = new Set<string>();
  const c = normalize(category);
  if (c.startsWith('carnes')) ['carne', 'proteina'].forEach((x) => t.add(x));
  if (c.startsWith('pescados')) ['carne', 'peixe', 'proteina'].forEach((x) => t.add(x));
  if (c.startsWith('leite')) t.add('laticinio');
  if (c.startsWith('ovos')) ['ovo', 'proteina'].forEach((x) => t.add(x));
  if (c.startsWith('cereais')) t.add('carbo');
  if (c.startsWith('frutas')) t.add('fruta');
  if (c.startsWith('verduras')) t.add('vegetal');
  if (c.startsWith('leguminosas')) t.add('leguminosa');
  if (c.startsWith('produtos acucarados')) t.add('doce');
  if (c.startsWith('bebidas')) t.add('bebida');
  if (c.startsWith('nozes') || c.startsWith('gorduras')) t.add('gordura');
  if (c.startsWith('alimentos preparados')) t.add('prato');
  if (has(name, /trigo|\bpao\b|macarr|biscoito|bolo|torrada|cevada|centeio|aveia|lasanha|pizza|croissant|bolacha|empada|esfiha|pastel|coxinha|quibe|kibe|nhoque|cuscuz paulista|cerveja/)) t.add('gluten');
  if (has(name, /leite|queijo|requeij|iogurte|manteiga|creme de leite|doce de leite|chocolate|sorvete|nata|coalhada|ricota/) && !has(name, /coco|soja|amendoa/)) t.add('laticinio');
  if (has(name, /\bovo|omelete|maionese|quindim|pudim/)) t.add('ovo');
  if (has(name, /\bmel\b/)) t.add('mel');
  if (has(name, /carne|frango|bovin|suin|porco|peixe|bacalhau|camar|atum|sardinha|salsicha|lingui|presunto|mortadela|bacon|toucinho|feijoada|charque|peru|picadinho|hamburg|kibe|quibe|esfiha|coxinha|empada|pastel|strogonoff|caldo de carne/)) {
    t.add('carne');
  }
  if (has(name, /cerveja|cachaca|vinho|caipirinha|whisky|vodka|licor/)) t.add('alcool');
  return Array.from(t);
}

const shortMeasure = (label: string) => label.replace(/\s*\(.*?\)\s*/g, '').trim();

export const TACO_FOODS: Food[] = TACO.foods.map(([id, name, kcal, protein, carbs, fat, fiber, ci, measures]) => {
  const category = TACO.categories[ci];
  const ms = (measures ?? [])
    .filter(([label]) => !/guia alimentar/i.test(label))
    .map(([label, grams]) => ({ label: `1 ${shortMeasure(label)}`, grams }));
  return {
    id: `taco:${id}`,
    name,
    source: 'taco',
    category,
    per100g: { kcal, protein, carbs, fat, fiber },
    servingG: ms[0]?.grams,
    servingLabel: ms[0]?.label,
    measures: ms.length ? ms : undefined,
    tags: tacoTags(name, category),
  } satisfies Food;
});

/**
 * Busca na base local (meus alimentos + básicos + TACO), sem acentos e por palavras.
 * Ranking: nome que começa com a busca > primeira palavra igual > contém tudo.
 */
export function searchLocalFoods(query: string, extra: Food[] = [], limit = 40): Food[] {
  const q = normalize(query);
  const tokens = q.split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const pool = [...extra, ...LOCAL_FOODS, ...TACO_FOODS];
  const sourceRank: Record<Food['source'], number> = { custom: 0, local: 1, openfoodfacts: 1, taco: 2 };
  const results: { f: Food; score: number }[] = [];
  for (const f of pool) {
    const hay = normalize(`${f.name} ${f.brand ?? ''}`);
    const words = hay.split(' ');
    if (!tokens.every((t) => words.some((w) => w.startsWith(t)) || (t.length > 3 && hay.includes(t)))) continue;
    let score = 3;
    if (hay.startsWith(q)) score = 0;
    else if (words[0].startsWith(tokens[0])) score = 1;
    else if (words.some((w) => w === tokens[0])) score = 2;
    // preparações prontas para consumo aparecem antes das cruas
    if (/\bcru\b|\bcrua\b/.test(hay)) score += 0.5;
    results.push({ f, score: score * 10 + sourceRank[f.source] });
  }
  return results
    .sort((a, b) => a.score - b.score || a.f.name.length - b.f.name.length)
    .slice(0, limit)
    .map((x) => x.f);
}

const EXCLUDED_TAGS: Record<DietRestriction, string[]> = {
  vegetariano: ['carne'],
  vegano: ['carne', 'laticinio', 'ovo', 'mel'],
  sem_lactose: ['laticinio'],
  sem_gluten: ['gluten'],
};

export function fitsRestrictions(food: Food, restrictions: DietRestriction[]): boolean {
  const tags = food.tags ?? [];
  return restrictions.every((r) => !EXCLUDED_TAGS[r].some((t) => tags.includes(t)));
}
