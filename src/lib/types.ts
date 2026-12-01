export type Sex = 'masculino' | 'feminino';

export type ActivityLevel = 'sedentario' | 'leve' | 'moderado' | 'intenso';

export type Goal = 'perder' | 'manter' | 'ganhar' | 'recomposicao';

export type TrainingType =
  | 'musculacao'
  | 'corrida'
  | 'caminhada'
  | 'ciclismo'
  | 'natacao'
  | 'funcional'
  | 'crossfit'
  | 'lutas'
  | 'futebol'
  | 'yoga'
  | 'danca'
  | 'outro';

export type DietRestriction = 'vegetariano' | 'vegano' | 'sem_lactose' | 'sem_gluten';

export type Intensity = 'leve' | 'moderada' | 'intensa';

export type MealType = 'cafe' | 'lanche_manha' | 'almoco' | 'lanche_tarde' | 'jantar' | 'ceia';

/** Ficha técnica do usuário */
export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  bodyFatPct?: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  trainingTypes: TrainingType[];
  trainingDaysPerWeek: number;
  trainingMinutes: number;
  trainingIntensity: Intensity;
  mealsPerDay: number;
  restrictions: DietRestriction[];
  wakeTime: string; // HH:MM
  sleepTime: string; // HH:MM
  notes?: string;
  /** Metas manuais (sobrescrevem as calculadas quando definidas) */
  customTargets?: Partial<MacroTargets>;
  updatedAt: string;
}

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface MacroTargets extends Macros {
  waterMl: number;
}

/** Alimento com valores por 100 g (ou 100 ml) */
export interface Food {
  id: string;
  name: string;
  brand?: string;
  source: 'local' | 'taco' | 'openfoodfacts' | 'custom';
  per100g: Macros;
  /** Porção padrão em gramas */
  servingG?: number;
  servingLabel?: string;
  /** Medidas caseiras (ex.: fatia, concha, colher de sopa) */
  measures?: { label: string; grams: number }[];
  barcode?: string;
  imageUrl?: string;
  category?: string;
  tags?: string[];
}

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealType;
  food: Food;
  grams: number;
  macros: Macros;
  createdAt: string;
}

export interface Workout {
  id: string;
  date: string;
  type: TrainingType;
  durationMin: number;
  intensity: Intensity;
  kcal: number;
  notes?: string;
  createdAt: string;
}

export interface WeightLog {
  date: string;
  kg: number;
}

export interface Reminder {
  id: string;
  label: string;
  hour: number;
  minute: number;
  enabled: boolean;
}

export interface NotificationSettings {
  enabled: boolean;
  meals: Reminder[];
  water: { enabled: boolean; everyHours: number; startHour: number; endHour: number };
  workout: { enabled: boolean; hour: number; minute: number; weekdays: number[] };
  weeklyReport: { enabled: boolean; weekday: number; hour: number; minute: number };
  dailySummary: { enabled: boolean; hour: number; minute: number };
}

export interface AppData {
  profile: Profile | null;
  entries: MealEntry[];
  workouts: Workout[];
  weights: WeightLog[];
  water: Record<string, number>;
  customFoods: Food[];
  favorites: string[];
  notifications: NotificationSettings;
}
