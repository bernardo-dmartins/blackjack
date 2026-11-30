import { Platform } from 'react-native';
import type { Food } from './types';

/**
 * Integração com a API pública do Open Food Facts (https://openfoodfacts.org).
 * Gratuita, sem chave, com muitos produtos industrializados brasileiros.
 */

const FIELDS = [
  'code',
  'product_name',
  'product_name_pt',
  'generic_name_pt',
  'brands',
  'nutriments',
  'serving_size',
  'serving_quantity',
  'allergens_tags',
  'labels_tags',
].join(',');

// No navegador o User-Agent não pode ser alterado e um cabeçalho extra dispararia
// uma requisição de pré-verificação CORS, então ele só é enviado no app nativo.
const HEADERS: Record<string, string> =
  Platform.OS === 'web'
    ? { Accept: 'application/json' }
    : { Accept: 'application/json', 'User-Agent': 'MacrosTrackerApp/1.0 (app pessoal)' };

interface OFFProduct {
  code?: string;
  product_name?: string;
  product_name_pt?: string;
  generic_name_pt?: string;
  brands?: string;
  nutriments?: Record<string, number | string | undefined>;
  serving_size?: string;
  serving_quantity?: number | string;
  allergens_tags?: string[];
  labels_tags?: string[];
}

const num = (v: unknown): number => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : NaN;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

export function parseOFFProduct(p: OFFProduct): Food | null {
  const name = (p.product_name_pt || p.product_name || p.generic_name_pt || '').trim();
  const n = p.nutriments ?? {};
  let kcal = num(n['energy-kcal_100g']);
  if (!Number.isFinite(kcal)) {
    const kj = num(n['energy_100g']);
    kcal = Number.isFinite(kj) ? kj / 4.184 : NaN;
  }
  const protein = num(n['proteins_100g']);
  const carbs = num(n['carbohydrates_100g']);
  const fat = num(n['fat_100g']);
  if (!name || !Number.isFinite(kcal) || ![protein, carbs, fat].some(Number.isFinite)) return null;

  const servingG = num(p.serving_quantity);
  const tags: string[] = [];
  const allergens = p.allergens_tags ?? [];
  if (allergens.some((a) => a.includes('milk'))) tags.push('laticinio');
  if (allergens.some((a) => a.includes('gluten'))) tags.push('gluten');
  if (allergens.some((a) => a.includes('egg'))) tags.push('ovo');
  if (allergens.some((a) => a.includes('fish'))) tags.push('carne', 'peixe');
  const labels = p.labels_tags ?? [];
  if (labels.some((l) => l.includes('no-lactose') || l.includes('lactose-free'))) {
    const i = tags.indexOf('laticinio');
    if (i >= 0) tags.splice(i, 1);
  }

  return {
    id: `off:${p.code ?? name}`,
    name,
    brand: p.brands?.split(',')[0]?.trim() || undefined,
    source: 'openfoodfacts',
    barcode: p.code,
    per100g: {
      kcal: Math.round(kcal),
      protein: r1(Number.isFinite(protein) ? protein : 0),
      carbs: r1(Number.isFinite(carbs) ? carbs : 0),
      fat: r1(Number.isFinite(fat) ? fat : 0),
      fiber: r1(Number.isFinite(num(n['fiber_100g'])) ? num(n['fiber_100g']) : 0),
    },
    servingG: Number.isFinite(servingG) && servingG > 0 ? servingG : undefined,
    servingLabel: p.serving_size || undefined,
    tags,
  };
}

async function fetchJson<T>(url: string, timeoutMs = 12000, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { headers: HEADERS, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function dedupe(list: Food[]): Food[] {
  const seen = new Set<string>();
  return list.filter((f) => {
    const key = f.barcode || `${f.name}|${f.brand}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Busca produtos por texto. Prioriza produtos vendidos no Brasil. */
export async function searchFoods(query: string, signal?: AbortSignal): Promise<Food[]> {
  const q = encodeURIComponent(query.trim());
  if (!q) return [];
  const build = (host: string) =>
    `https://${host}.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&fields=${FIELDS}`;

  const parse = (data: { products?: OFFProduct[] }) =>
    (data.products ?? []).map(parseOFFProduct).filter((f): f is Food => f !== null);

  let results: Food[] = [];
  try {
    results = parse(await fetchJson<{ products?: OFFProduct[] }>(build('br'), 12000, signal));
  } catch (e) {
    if (signal?.aborted) throw e;
  }
  if (results.length < 8 && !signal?.aborted) {
    try {
      results = results.concat(
        parse(await fetchJson<{ products?: OFFProduct[] }>(build('world'), 12000, signal)),
      );
    } catch (e) {
      if (!results.length) throw e;
    }
  }
  return dedupe(results);
}

/** Busca um produto pelo código de barras (EAN/UPC). */
export async function getFoodByBarcode(barcode: string): Promise<Food | null> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`;
  const data = await fetchJson<{ status?: number; product?: OFFProduct }>(url);
  if (data.status !== 1 || !data.product) return null;
  return parseOFFProduct({ ...data.product, code: data.product.code ?? barcode });
}

/** Cache em memória para passar alimentos entre telas sem serializar nos params. */
const foodCache = new Map<string, Food>();

export function cacheFood(food: Food): string {
  foodCache.set(food.id, food);
  return food.id;
}

export function getCachedFood(id: string): Food | undefined {
  return foodCache.get(id);
}
