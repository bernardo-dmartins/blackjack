import type {
  ActivityLevel,
  Food,
  Intensity,
  MacroTargets,
  Macros,
  MealEntry,
  Profile,
  TrainingType,
  Workout,
} from './types';

export const ZERO_MACROS: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

/** Fator de atividade do dia a dia (sem contar treinos, que entram separados) */
const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentario: 1.2,
  leve: 1.35,
  moderado: 1.5,
  intenso: 1.65,
};

/** MET aproximado (Compendium of Physical Activities) */
export const TRAINING_MET: Record<TrainingType, number> = {
  musculacao: 5.0,
  corrida: 9.8,
  caminhada: 3.8,
  ciclismo: 7.5,
  natacao: 7.0,
  funcional: 8.0,
  crossfit: 8.0,
  lutas: 9.0,
  futebol: 7.0,
  yoga: 3.0,
  danca: 5.5,
  outro: 5.0,
};

const INTENSITY_FACTOR: Record<Intensity, number> = {
  leve: 0.8,
  moderada: 1,
  intensa: 1.25,
};

export function round(n: number, digits = 0): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

/** Taxa metabólica basal — Mifflin-St Jeor (ou Katch-McArdle se houver % de gordura) */
export function bmr(p: Pick<Profile, 'sex' | 'weightKg' | 'heightCm' | 'age' | 'bodyFatPct'>): number {
  if (p.bodyFatPct && p.bodyFatPct > 3 && p.bodyFatPct < 60) {
    const lean = p.weightKg * (1 - p.bodyFatPct / 100);
    return 370 + 21.6 * lean;
  }
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'masculino' ? base + 5 : base - 161;
}

/** Gasto do dia sem treino (TMB × fator de atividade) */
export function baseExpenditure(p: Profile): number {
  return bmr(p) * ACTIVITY_FACTOR[p.activityLevel];
}

export function workoutKcal(
  type: TrainingType,
  durationMin: number,
  intensity: Intensity,
  weightKg: number,
): number {
  // MET líquido (descontando o repouso, que já está na TMB)
  const met = Math.max(TRAINING_MET[type] * INTENSITY_FACTOR[intensity] - 1, 0.5);
  return round(met * weightKg * (durationMin / 60));
}

/** Média diária de gasto com treinos com base na rotina declarada na ficha */
export function plannedTrainingKcalPerDay(p: Profile): number {
  if (!p.trainingDaysPerWeek || !p.trainingTypes.length) return 0;
  const perSession =
    p.trainingTypes.reduce(
      (acc, t) => acc + workoutKcal(t, p.trainingMinutes, p.trainingIntensity, p.weightKg),
      0,
    ) / p.trainingTypes.length;
  return (perSession * p.trainingDaysPerWeek) / 7;
}

/** Gasto energético total médio (TDEE) */
export function tdee(p: Profile): number {
  return baseExpenditure(p) + plannedTrainingKcalPerDay(p);
}

const GOAL_KCAL_FACTOR = { perder: 0.8, manter: 1, ganhar: 1.1, recomposicao: 0.92 } as const;

/** Proteína em g/kg conforme objetivo e tipo de treino */
function proteinPerKg(p: Profile): number {
  const lifts = p.trainingTypes.some((t) => ['musculacao', 'crossfit', 'funcional', 'lutas'].includes(t));
  const base = { perder: 2.0, manter: 1.6, ganhar: 1.8, recomposicao: 2.1 }[p.goal];
  if (!lifts && p.trainingDaysPerWeek < 2) return Math.max(base - 0.4, 1.2);
  if (!lifts) return base - 0.2;
  return base;
}

/** Peso de referência para proteína (evita superestimar em pessoas com IMC alto) */
function referenceWeight(p: Profile): number {
  const bmi = p.weightKg / (p.heightCm / 100) ** 2;
  if (bmi <= 30) return p.weightKg;
  return 25 * (p.heightCm / 100) ** 2 + 0.25 * (p.weightKg - 25 * (p.heightCm / 100) ** 2);
}

export function calculateTargets(p: Profile): MacroTargets {
  const minKcal = p.sex === 'masculino' ? 1500 : 1200;
  const kcal = Math.max(tdee(p) * GOAL_KCAL_FACTOR[p.goal], minKcal);
  const protein = proteinPerKg(p) * referenceWeight(p);
  const fatPct = p.goal === 'perder' ? 0.27 : 0.25;
  const fat = Math.max((kcal * fatPct) / 9, 0.7 * p.weightKg);
  const carbs = Math.max((kcal - protein * 4 - fat * 9) / 4, 50);
  const fiber = Math.min(Math.max((kcal / 1000) * 14, 25), 45);
  const waterMl = p.weightKg * 35 + (p.trainingDaysPerWeek > 0 ? 500 : 0);
  const computed: MacroTargets = {
    kcal: round(kcal / 10) * 10,
    protein: round(protein),
    carbs: round(carbs),
    fat: round(fat),
    fiber: round(fiber),
    waterMl: round(waterMl / 100) * 100,
  };
  return { ...computed, ...stripEmpty(p.customTargets) };
}

function stripEmpty(t?: Partial<MacroTargets>): Partial<MacroTargets> {
  if (!t) return {};
  const out: Partial<MacroTargets> = {};
  (Object.keys(t) as (keyof MacroTargets)[]).forEach((k) => {
    const v = t[k];
    if (typeof v === 'number' && v > 0) out[k] = v;
  });
  return out;
}

export function macrosFor(food: Food, grams: number): Macros {
  const f = grams / 100;
  return {
    kcal: round(food.per100g.kcal * f),
    protein: round(food.per100g.protein * f, 1),
    carbs: round(food.per100g.carbs * f, 1),
    fat: round(food.per100g.fat * f, 1),
    fiber: round(food.per100g.fiber * f, 1),
  };
}

export function sumMacros(list: Macros[]): Macros {
  return list.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
      fiber: acc.fiber + (m.fiber || 0),
    }),
    { ...ZERO_MACROS },
  );
}

export function dayTotals(entries: MealEntry[], date: string): Macros {
  return sumMacros(entries.filter((e) => e.date === date).map((e) => e.macros));
}

export function dayWorkoutKcal(workouts: Workout[], date: string): number {
  return workouts.filter((w) => w.date === date).reduce((a, w) => a + w.kcal, 0);
}

export function bmi(p: Pick<Profile, 'weightKg' | 'heightCm'>): number {
  return p.weightKg / (p.heightCm / 100) ** 2;
}

export function bmiLabel(v: number): string {
  if (v < 18.5) return 'Abaixo do peso';
  if (v < 25) return 'Peso adequado';
  if (v < 30) return 'Sobrepeso';
  return 'Obesidade';
}

/** Percentual de calorias vindas de cada macro */
export function macroSplit(m: Macros): { protein: number; carbs: number; fat: number } {
  const total = m.protein * 4 + m.carbs * 4 + m.fat * 9;
  if (!total) return { protein: 0, carbs: 0, fat: 0 };
  return {
    protein: (m.protein * 4) / total,
    carbs: (m.carbs * 4) / total,
    fat: (m.fat * 9) / total,
  };
}
