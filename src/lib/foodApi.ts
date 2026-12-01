import { Platform } from 'react-native';
import type { Food } from './types';

/**
 * Integração com o Open Food Facts (https://openfoodfacts.org): base colaborativa,
 * gratuita e sem chave, com dezenas de milhares de produtos vendidos no Brasil.
 *
 * Busca por texto:
 *   1. search-a-licious (search.openfoodfacts.org) — busca nova, rápida e ordenada
 *      por relevância, filtrando produtos do Brasil;
 *   2. search.pl (legado) — usado só como reserva, pois é lento e tem limite de uso.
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
  'image_front_small_url',
  'image_small_url',
];

// No navegador o User-Agent não pode ser alterado e um cabeçalho extra dispararia
// uma pré-verificação CORS, então ele só é enviado no app nativo.
const HEADERS: Record<string, string> =
  Platform.OS === 'web'
    ? { Accept: 'application/json' }
    : { Accept: 'application/json', 'User-Agent': 'MacrosTrackerApp/1.0 (app pessoal)' };

type Text = string | string[] | Record<string, string> | undefined;

interface OFFProduct {
  code?: string;
  product_name?: Text;
  product_name_pt?: Text;
  generic_name_pt?: Text;
  brands?: Text;
  nutriments?: Record<string, number | string | undefined>;
  serving_size?: string;
  serving_quantity?: number | string;
  allergens_tags?: string[];
  labels_tags?: string[];
  image_front_small_url?: string;
  image_small_url?: string;
}

/** Campos de texto podem vir como string, lista ou objeto por idioma */
function text(v: Text): string {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.filter(Boolean).join(', ');
  return v.pt || v.main || v.en || Object.values(v).find(Boolean) || '';
}

const num = (v: unknown): number => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : NaN;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim();

export function parseOFFProduct(p: OFFProduct): Food | null {
  const name = cleanName(text(p.product_name_pt) || text(p.product_name) || text(p.generic_name_pt));
  const n = p.nutriments ?? {};
  let kcal = num(n['energy-kcal_100g']);
  if (!Number.isFinite(kcal)) {
    const kj = num(n['energy_100g']) || num(n['energy-kj_100g']);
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
  const fiber = num(n['fiber_100g']);
  const brand = text(p.brands).split(',')[0]?.trim();
  const hasServing = Number.isFinite(servingG) && servingG > 0 && servingG < 2000;

  return {
    id: `off:${p.code ?? name}`,
    name,
    brand: brand || undefined,
    source: 'openfoodfacts',
    barcode: p.code,
    imageUrl: p.image_front_small_url || p.image_small_url || undefined,
    per100g: {
      kcal: Math.round(kcal),
      protein: r1(Number.isFinite(protein) ? protein : 0),
      carbs: r1(Number.isFinite(carbs) ? carbs : 0),
      fat: r1(Number.isFinite(fat) ? fat : 0),
      fiber: r1(Number.isFinite(fiber) ? fiber : 0),
    },
    servingG: hasServing ? servingG : undefined,
    servingLabel: hasServing ? `1 porção (${p.serving_size || `${servingG} g`})` : undefined,
    tags,
  };
}

export class SearchError extends Error {
  constructor(
    message: string,
    public reason: 'timeout' | 'offline' | 'http' | 'parse',
  ) {
    super(message);
  }
}

async function fetchJson<T>(url: string, timeoutMs: number, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    let res: Response;
    try {
      res = await fetch(url, { headers: HEADERS, signal: controller.signal });
    } catch (e) {
      if (signal?.aborted) throw e;
      if (timedOut) throw new SearchError('A busca demorou demais', 'timeout');
      throw new SearchError('Sem conexão com o servidor', 'offline');
    }
    if (!res.ok) throw new SearchError(`Servidor respondeu ${res.status}`, 'http');
    try {
      return (await res.json()) as T;
    } catch {
      throw new SearchError('Resposta inválida do servidor', 'parse');
    }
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

const parseList = (products: OFFProduct[] | undefined) =>
  (products ?? []).map(parseOFFProduct).filter((f): f is Food => f !== null);

/** Busca nova (search-a-licious) */
async function searchALicious(query: string, brazilOnly: boolean, signal?: AbortSignal): Promise<Food[]> {
  const q = brazilOnly ? `${query} countries_tags:"en:brazil"` : query;
  const url =
    'https://search.openfoodfacts.org/search?' +
    `q=${encodeURIComponent(q)}&langs=pt,en&page_size=40&fields=${FIELDS.join(',')}`;
  const data = await fetchJson<{ hits?: OFFProduct[]; products?: OFFProduct[] }>(url, 9000, signal);
  return parseList(data.hits ?? data.products);
}

/** Busca legada (search.pl) */
async function searchLegacy(query: string, signal?: AbortSignal): Promise<Food[]> {
  const url =
    'https://world.openfoodfacts.org/cgi/search.pl?' +
    `search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=30` +
    `&lc=pt&cc=br&sort_by=unique_scans_n&fields=${FIELDS.join(',')}`;
  const data = await fetchJson<{ products?: OFFProduct[] }>(url, 15000, signal);
  return parseList(data.products);
}

const cache = new Map<string, Food[]>();

/** Busca produtos por texto, priorizando os vendidos no Brasil. */
export async function searchFoods(query: string, signal?: AbortSignal): Promise<Food[]> {
  const key = query.trim().toLowerCase();
  if (!key) return [];
  const hit = cache.get(key);
  if (hit) return hit;

  let results: Food[] = [];
  let firstError: unknown;
  try {
    results = await searchALicious(key, true, signal);
    if (results.length < 10 && !signal?.aborted) {
      results = results.concat(await searchALicious(key, false, signal));
    }
  } catch (e) {
    if (signal?.aborted) throw e;
    firstError = e;
  }
  if (!results.length && !signal?.aborted) {
    try {
      results = await searchLegacy(key, signal);
    } catch (e) {
      if (signal?.aborted) throw e;
      throw firstError ?? e;
    }
  }
  results = dedupe(results);
  cache.set(key, results);
  return results;
}

/** Busca um produto pelo código de barras (EAN/UPC). */
export async function getFoodByBarcode(barcode: string): Promise<Food | null> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${FIELDS.join(',')}`;
  const data = await fetchJson<{ status?: number; product?: OFFProduct }>(url, 12000);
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
