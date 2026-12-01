import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { todayKey, uid } from '@/lib/dates';
import { LOCAL_FOODS, TACO_FOODS } from '@/lib/localFoods';
import { DEFAULT_NOTIFICATIONS, rescheduleAll } from '@/lib/notifications';
import { calculateTargets, macrosFor } from '@/lib/nutrition';
import type {
  AppData,
  Food,
  MacroTargets,
  MealEntry,
  MealType,
  NotificationSettings,
  Profile,
  Workout,
} from '@/lib/types';

const STORAGE_KEY = '@macros/data/v1';

const EMPTY: AppData = {
  profile: null,
  entries: [],
  workouts: [],
  weights: [],
  water: {},
  customFoods: [],
  favorites: [],
  notifications: DEFAULT_NOTIFICATIONS,
};

interface Store {
  ready: boolean;
  data: AppData;
  targets: MacroTargets | null;
  saveProfile: (p: Omit<Profile, 'updatedAt'>) => void;
  addEntry: (input: { date: string; meal: MealType; food: Food; grams: number }) => MealEntry;
  updateEntry: (id: string, patch: { grams?: number; meal?: MealType; date?: string }) => void;
  removeEntry: (id: string) => void;
  copyMeal: (fromDate: string, meal: MealType, toDate: string) => number;
  addWorkout: (w: Omit<Workout, 'id' | 'createdAt'>) => Workout;
  removeWorkout: (id: string) => void;
  logWeight: (kg: number, date?: string) => void;
  addWater: (date: string, ml: number) => void;
  saveCustomFood: (f: Omit<Food, 'id' | 'source'> & { id?: string }) => Food;
  removeCustomFood: (id: string) => void;
  toggleFavorite: (food: Food) => void;
  saveNotifications: (s: NotificationSettings) => Promise<number>;
  exportJson: () => string;
  importData: (json: string) => void;
  resetAll: () => Promise<void>;
  recentFoods: (limit?: number) => Food[];
  favoriteFoods: () => Food[];
}

const Ctx = createContext<Store | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppData>;
          setData({
            ...EMPTY,
            ...parsed,
            notifications: { ...DEFAULT_NOTIFICATIONS, ...(parsed.notifications ?? {}) },
          });
        }
      } catch (e) {
        console.warn('Falha ao carregar dados', e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((e) =>
        console.warn('Falha ao salvar dados', e),
      );
    }, 250);
  }, [data, ready]);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), []);

  const saveProfile = useCallback<Store['saveProfile']>(
    (p) =>
      update((d) => {
        const today = todayKey();
        const weights =
          !d.profile || d.profile.weightKg !== p.weightKg
            ? [...d.weights.filter((w) => w.date !== today), { date: today, kg: p.weightKg }]
            : d.weights;
        return { ...d, profile: { ...p, updatedAt: new Date().toISOString() }, weights };
      }),
    [update],
  );

  const addEntry = useCallback<Store['addEntry']>(
    ({ date, meal, food, grams }) => {
      const entry: MealEntry = {
        id: uid(),
        date,
        meal,
        food,
        grams,
        macros: macrosFor(food, grams),
        createdAt: new Date().toISOString(),
      };
      update((d) => ({ ...d, entries: [...d.entries, entry] }));
      return entry;
    },
    [update],
  );

  const updateEntry = useCallback<Store['updateEntry']>(
    (id, patch) =>
      update((d) => ({
        ...d,
        entries: d.entries.map((e) => {
          if (e.id !== id) return e;
          const grams = patch.grams ?? e.grams;
          return { ...e, ...patch, grams, macros: macrosFor(e.food, grams) };
        }),
      })),
    [update],
  );

  const removeEntry = useCallback<Store['removeEntry']>(
    (id) => update((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) })),
    [update],
  );

  const copyMeal = useCallback<Store['copyMeal']>(
    (fromDate, meal, toDate) => {
      const src = data.entries.filter((e) => e.date === fromDate && e.meal === meal);
      if (!src.length) return 0;
      const now = new Date().toISOString();
      update((d) => ({
        ...d,
        entries: [...d.entries, ...src.map((e) => ({ ...e, id: uid(), date: toDate, createdAt: now }))],
      }));
      return src.length;
    },
    [data.entries, update],
  );

  const addWorkout = useCallback<Store['addWorkout']>(
    (w) => {
      const workout: Workout = { ...w, id: uid(), createdAt: new Date().toISOString() };
      update((d) => ({ ...d, workouts: [...d.workouts, workout] }));
      return workout;
    },
    [update],
  );

  const removeWorkout = useCallback<Store['removeWorkout']>(
    (id) => update((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) })),
    [update],
  );

  const logWeight = useCallback<Store['logWeight']>(
    (kg, date = todayKey()) =>
      update((d) => ({
        ...d,
        weights: [...d.weights.filter((w) => w.date !== date), { date, kg }].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
        profile: d.profile && date === todayKey() ? { ...d.profile, weightKg: kg } : d.profile,
      })),
    [update],
  );

  const addWater = useCallback<Store['addWater']>(
    (date, ml) =>
      update((d) => ({ ...d, water: { ...d.water, [date]: Math.max((d.water[date] ?? 0) + ml, 0) } })),
    [update],
  );

  const saveCustomFood = useCallback<Store['saveCustomFood']>(
    (f) => {
      const food: Food = { ...f, id: f.id ?? `custom:${uid()}`, source: 'custom' };
      update((d) => ({
        ...d,
        customFoods: [food, ...d.customFoods.filter((c) => c.id !== food.id)],
      }));
      return food;
    },
    [update],
  );

  const removeCustomFood = useCallback<Store['removeCustomFood']>(
    (id) =>
      update((d) => ({
        ...d,
        customFoods: d.customFoods.filter((c) => c.id !== id),
        favorites: d.favorites.filter((f) => f !== id),
      })),
    [update],
  );

  const toggleFavorite = useCallback<Store['toggleFavorite']>(
    (food) =>
      update((d) => {
        const isFav = d.favorites.includes(food.id);
        // alimentos da API são guardados como "custom" para continuarem disponíveis offline
        const customFoods =
          !isFav && food.source === 'openfoodfacts' && !d.customFoods.some((c) => c.id === food.id)
            ? [food, ...d.customFoods]
            : d.customFoods;
        return {
          ...d,
          customFoods,
          favorites: isFav ? d.favorites.filter((f) => f !== food.id) : [...d.favorites, food.id],
        };
      }),
    [update],
  );

  const saveNotifications = useCallback<Store['saveNotifications']>(
    async (s) => {
      update((d) => ({ ...d, notifications: s }));
      return rescheduleAll(s);
    },
    [update],
  );

  const exportJson = useCallback<Store['exportJson']>(
    () => JSON.stringify({ app: 'macros', version: 1, exportedAt: new Date().toISOString(), data }),
    [data],
  );

  const importData = useCallback<Store['importData']>((json) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json.trim());
    } catch {
      throw new Error('O conteúdo não é um backup válido (JSON).');
    }
    // aceita o formato atual ({ app, version, data }) e o formato antigo (dados direto)
    const raw = (parsed && typeof parsed === 'object' && 'data' in parsed ? (parsed as { data: unknown }).data : parsed) as
      | Partial<AppData>
      | null;
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) {
      throw new Error('Esse arquivo não parece ser um backup do Macros.');
    }
    setData({
      ...EMPTY,
      ...raw,
      entries: raw.entries,
      workouts: Array.isArray(raw.workouts) ? raw.workouts : [],
      weights: Array.isArray(raw.weights) ? raw.weights : [],
      customFoods: Array.isArray(raw.customFoods) ? raw.customFoods : [],
      favorites: Array.isArray(raw.favorites) ? raw.favorites : [],
      water: raw.water && typeof raw.water === 'object' ? raw.water : {},
      notifications: { ...DEFAULT_NOTIFICATIONS, ...(raw.notifications ?? {}) },
    });
  }, []);

  const resetAll = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    await rescheduleAll({ ...DEFAULT_NOTIFICATIONS, enabled: false });
    setData(EMPTY);
  }, []);

  const recentFoods = useCallback<Store['recentFoods']>(
    (limit = 20) => {
      const seen = new Set<string>();
      const out: Food[] = [];
      for (let i = data.entries.length - 1; i >= 0 && out.length < limit; i--) {
        const f = data.entries[i].food;
        if (seen.has(f.id)) continue;
        seen.add(f.id);
        out.push(f);
      }
      return out;
    },
    [data.entries],
  );

  const favoriteFoods = useCallback<Store['favoriteFoods']>(() => {
    const byId = new Map<string, Food>();
    data.customFoods.forEach((f) => byId.set(f.id, f));
    data.entries.forEach((e) => byId.set(e.food.id, e.food));
    LOCAL_FOODS.forEach((f) => byId.set(f.id, f));
    TACO_FOODS.forEach((f) => byId.set(f.id, f));
    return data.favorites.map((id) => byId.get(id)).filter((f): f is Food => !!f);
  }, [data.customFoods, data.entries, data.favorites]);

  const targets = useMemo(() => (data.profile ? calculateTargets(data.profile) : null), [data.profile]);

  const value: Store = {
    ready,
    data,
    targets,
    saveProfile,
    addEntry,
    updateEntry,
    removeEntry,
    copyMeal,
    addWorkout,
    removeWorkout,
    logWeight,
    addWater,
    saveCustomFood,
    removeCustomFood,
    toggleFavorite,
    saveNotifications,
    exportJson,
    importData,
    resetAll,
    recentFoods,
    favoriteFoods,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore precisa estar dentro de <AppProvider>');
  return ctx;
}
