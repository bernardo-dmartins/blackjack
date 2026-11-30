import type {
  ActivityLevel,
  DietRestriction,
  Goal,
  Intensity,
  MealType,
  Sex,
  TrainingType,
} from './types';

export const SEX_LABELS: Record<Sex, string> = {
  masculino: 'Masculino',
  feminino: 'Feminino',
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { label: string; hint: string }> = {
  sedentario: { label: 'Sedentário', hint: 'Trabalho sentado, pouco movimento no dia' },
  leve: { label: 'Levemente ativo', hint: 'Caminha um pouco, fica em pé às vezes' },
  moderado: { label: 'Ativo', hint: 'Passa boa parte do dia em pé / se movendo' },
  intenso: { label: 'Muito ativo', hint: 'Trabalho físico pesado' },
};

export const GOAL_LABELS: Record<Goal, { label: string; hint: string }> = {
  perder: { label: 'Perder gordura', hint: 'Déficit calórico moderado' },
  manter: { label: 'Manter peso', hint: 'Calorias de manutenção' },
  ganhar: { label: 'Ganhar massa', hint: 'Superávit calórico controlado' },
  recomposicao: { label: 'Recomposição', hint: 'Perder gordura e ganhar músculo' },
};

export const TRAINING_LABELS: Record<TrainingType, string> = {
  musculacao: 'Musculação',
  corrida: 'Corrida',
  caminhada: 'Caminhada',
  ciclismo: 'Ciclismo',
  natacao: 'Natação',
  funcional: 'Funcional / HIIT',
  crossfit: 'Crossfit',
  lutas: 'Lutas',
  futebol: 'Futebol / esportes',
  yoga: 'Yoga / Pilates',
  danca: 'Dança',
  outro: 'Outro',
};

export const TRAINING_ICONS: Record<TrainingType, string> = {
  musculacao: 'barbell',
  corrida: 'walk',
  caminhada: 'footsteps',
  ciclismo: 'bicycle',
  natacao: 'water',
  funcional: 'flash',
  crossfit: 'fitness',
  lutas: 'hand-left',
  futebol: 'football',
  yoga: 'leaf',
  danca: 'musical-notes',
  outro: 'ellipsis-horizontal-circle',
};

export const INTENSITY_LABELS: Record<Intensity, string> = {
  leve: 'Leve',
  moderada: 'Moderada',
  intensa: 'Intensa',
};

export const RESTRICTION_LABELS: Record<DietRestriction, string> = {
  vegetariano: 'Vegetariano',
  vegano: 'Vegano',
  sem_lactose: 'Sem lactose',
  sem_gluten: 'Sem glúten',
};

export const MEAL_ORDER: MealType[] = [
  'cafe',
  'lanche_manha',
  'almoco',
  'lanche_tarde',
  'jantar',
  'ceia',
];

export const MEAL_LABELS: Record<MealType, string> = {
  cafe: 'Café da manhã',
  lanche_manha: 'Lanche da manhã',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche da tarde',
  jantar: 'Jantar',
  ceia: 'Ceia',
};

export const MEAL_ICONS: Record<MealType, string> = {
  cafe: 'cafe',
  lanche_manha: 'nutrition',
  almoco: 'restaurant',
  lanche_tarde: 'ice-cream',
  jantar: 'moon',
  ceia: 'bed',
};

/** Sugere a refeição pelo horário atual */
export function mealForNow(date = new Date()): MealType {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h < 9.5) return 'cafe';
  if (h < 11.5) return 'lanche_manha';
  if (h < 15) return 'almoco';
  if (h < 18.5) return 'lanche_tarde';
  if (h < 21.5) return 'jantar';
  return 'ceia';
}
