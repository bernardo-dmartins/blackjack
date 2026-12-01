import { addDays, weekDays, weekdayShort } from './dates';
import { MEAL_LABELS } from './labels';
import { baseExpenditure, dayTotals, round, sumMacros, ZERO_MACROS } from './nutrition';
import type { AppData, MacroTargets, Macros, MealType, Workout } from './types';

export interface DayStats {
  date: string;
  label: string;
  totals: Macros;
  entries: number;
  meals: number;
  mealTypes: MealType[];
  workouts: Workout[];
  workoutKcal: number;
  expenditure: number;
  balance: number;
  waterMl: number;
  logged: boolean;
}

export type InsightTone = 'good' | 'warn' | 'info';

export interface Insight {
  tone: InsightTone;
  icon: string;
  text: string;
}

export interface WeekStats {
  start: string;
  days: DayStats[];
  loggedDays: number;
  avg: Macros;
  avgWater: number;
  totalIntake: number;
  totalExpenditure: number;
  netBalance: number;
  estWeightChangeKg: number;
  totalMeals: number;
  totalEntries: number;
  mealFrequency: { meal: MealType; label: string; count: number }[];
  workouts: Workout[];
  workoutMinutes: number;
  workoutKcal: number;
  kcalAdherenceDays: number;
  proteinHitDays: number;
  topFoods: { name: string; count: number; kcal: number }[];
  weightStart?: number;
  weightEnd?: number;
  score: number;
  insights: Insight[];
}

export function computeWeek(data: AppData, start: string, targets: MacroTargets): WeekStats {
  const keys = weekDays(start);
  const base = data.profile ? baseExpenditure(data.profile) : 0;

  const days: DayStats[] = keys.map((date) => {
    const dayEntries = data.entries.filter((e) => e.date === date);
    const totals = dayTotals(data.entries, date);
    const workouts = data.workouts.filter((w) => w.date === date);
    const workoutKcal = workouts.reduce((a, w) => a + w.kcal, 0);
    const mealTypes = Array.from(new Set(dayEntries.map((e) => e.meal)));
    const expenditure = round(base + workoutKcal);
    return {
      date,
      label: weekdayShort(date),
      totals,
      entries: dayEntries.length,
      meals: mealTypes.length,
      mealTypes,
      workouts,
      workoutKcal,
      expenditure,
      balance: round(totals.kcal - expenditure),
      waterMl: data.water[date] ?? 0,
      logged: dayEntries.length > 0,
    };
  });

  const logged = days.filter((d) => d.logged);
  const n = logged.length || 1;
  const sum = sumMacros(logged.map((d) => d.totals));
  const avg: Macros = logged.length
    ? {
        kcal: round(sum.kcal / n),
        protein: round(sum.protein / n),
        carbs: round(sum.carbs / n),
        fat: round(sum.fat / n),
        fiber: round(sum.fiber / n),
      }
    : { ...ZERO_MACROS };

  const totalIntake = round(sum.kcal);
  const totalExpenditure = round(logged.reduce((a, d) => a + d.expenditure, 0));
  const netBalance = totalIntake - totalExpenditure;

  const mealCounts = new Map<MealType, number>();
  days.forEach((d) => d.mealTypes.forEach((m) => mealCounts.set(m, (mealCounts.get(m) ?? 0) + 1)));
  const mealFrequency = Array.from(mealCounts.entries())
    .map(([meal, count]) => ({ meal, label: MEAL_LABELS[meal], count }))
    .sort((a, b) => b.count - a.count);

  const weekEntries = data.entries.filter((e) => keys.includes(e.date));
  const foodMap = new Map<string, { name: string; count: number; kcal: number }>();
  weekEntries.forEach((e) => {
    const cur = foodMap.get(e.food.name) ?? { name: e.food.name, count: 0, kcal: 0 };
    cur.count++;
    cur.kcal += e.macros.kcal;
    foodMap.set(e.food.name, cur);
  });
  const topFoods = Array.from(foodMap.values())
    .sort((a, b) => b.count - a.count || b.kcal - a.kcal)
    .slice(0, 5);

  const workouts = days.flatMap((d) => d.workouts);
  const workoutMinutes = workouts.reduce((a, w) => a + w.durationMin, 0);
  const workoutKcal = workouts.reduce((a, w) => a + w.kcal, 0);

  const kcalAdherenceDays = logged.filter(
    (d) => Math.abs(d.totals.kcal - targets.kcal) <= targets.kcal * 0.1,
  ).length;
  const proteinHitDays = logged.filter((d) => d.totals.protein >= targets.protein * 0.9).length;

  const end = addDays(start, 6);
  const weekWeights = data.weights
    .filter((w) => w.date >= start && w.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date));
  const prevWeight = data.weights
    .filter((w) => w.date < start)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const weightStart = prevWeight?.kg ?? weekWeights[0]?.kg;
  const weightEnd = weekWeights[weekWeights.length - 1]?.kg;

  const avgWater = round(logged.reduce((a, d) => a + d.waterMl, 0) / n);

  const plannedTraining = data.profile?.trainingDaysPerWeek ?? 0;

  // Pontuação: registro (25) + calorias (30) + proteína (25) + treinos (20)
  const score = logged.length
    ? round(
        (logged.length / 7) * 25 +
          (kcalAdherenceDays / 7) * 30 +
          (proteinHitDays / 7) * 25 +
          (plannedTraining ? Math.min(workouts.length / plannedTraining, 1) * 20 : 20),
      )
    : 0;

  const insights = buildInsights({
    loggedDays: logged.length,
    avg,
    targets,
    kcalAdherenceDays,
    proteinHitDays,
    workoutsCount: workouts.length,
    plannedTraining,
    netBalance,
    avgWater,
    goal: data.profile?.goal,
    avgMeals: logged.reduce((a, d) => a + d.meals, 0) / n,
    mealsPerDay: data.profile?.mealsPerDay ?? 4,
  });

  return {
    start,
    days,
    loggedDays: logged.length,
    avg,
    avgWater,
    totalIntake,
    totalExpenditure,
    netBalance,
    estWeightChangeKg: round(netBalance / 7700, 2),
    totalMeals: days.reduce((a, d) => a + d.meals, 0),
    totalEntries: weekEntries.length,
    mealFrequency,
    workouts,
    workoutMinutes,
    workoutKcal,
    kcalAdherenceDays,
    proteinHitDays,
    topFoods,
    weightStart,
    weightEnd,
    score,
    insights,
  };
}

function buildInsights(x: {
  loggedDays: number;
  avg: Macros;
  targets: MacroTargets;
  kcalAdherenceDays: number;
  proteinHitDays: number;
  workoutsCount: number;
  plannedTraining: number;
  netBalance: number;
  avgWater: number;
  goal?: string;
  avgMeals: number;
  mealsPerDay: number;
}): Insight[] {
  const out: Insight[] = [];
  if (!x.loggedDays) {
    out.push({ tone: 'info', icon: 'calendar', text: 'Nenhuma refeição registrada nesta semana ainda.' });
    return out;
  }
  if (x.loggedDays < 5) {
    out.push({
      tone: 'warn',
      icon: 'create',
      text: `Você registrou ${x.loggedDays} de 7 dias. Registrar todos os dias deixa a análise bem mais precisa.`,
    });
  } else {
    out.push({ tone: 'good', icon: 'checkmark-circle', text: `Ótima consistência: ${x.loggedDays}/7 dias registrados.` });
  }

  const kcalDiff = x.avg.kcal - x.targets.kcal;
  if (Math.abs(kcalDiff) <= x.targets.kcal * 0.08) {
    out.push({ tone: 'good', icon: 'flame', text: `Média de ${x.avg.kcal} kcal/dia — dentro da meta de ${x.targets.kcal} kcal.` });
  } else if (kcalDiff > 0) {
    out.push({
      tone: x.goal === 'ganhar' ? 'info' : 'warn',
      icon: 'trending-up',
      text: `Média de ${Math.round(kcalDiff)} kcal/dia acima da meta.${x.goal === 'perder' ? ' Isso pode travar a perda de gordura.' : ''}`,
    });
  } else {
    out.push({
      tone: x.goal === 'perder' ? 'info' : 'warn',
      icon: 'trending-down',
      text: `Média de ${Math.round(-kcalDiff)} kcal/dia abaixo da meta.${x.goal === 'ganhar' ? ' Para ganhar massa, você precisa comer mais.' : ''}`,
    });
  }

  if (x.avg.protein >= x.targets.protein * 0.9) {
    out.push({ tone: 'good', icon: 'barbell', text: `Proteína em dia: média de ${x.avg.protein} g (meta ${x.targets.protein} g).` });
  } else {
    out.push({
      tone: 'warn',
      icon: 'egg',
      text: `Proteína baixa: média de ${x.avg.protein} g vs meta de ${x.targets.protein} g. Bateu a meta em ${x.proteinHitDays} dia(s).`,
    });
  }

  if (x.avg.fiber < x.targets.fiber * 0.7) {
    out.push({ tone: 'warn', icon: 'leaf', text: `Fibras baixas (${x.avg.fiber} g/dia). Inclua mais verduras, frutas, feijão e grãos integrais.` });
  }

  if (x.plannedTraining) {
    if (x.workoutsCount >= x.plannedTraining) {
      out.push({ tone: 'good', icon: 'fitness', text: `Treinos: ${x.workoutsCount}/${x.plannedTraining} planejados. Mandou bem!` });
    } else {
      out.push({ tone: 'warn', icon: 'fitness', text: `Treinos: ${x.workoutsCount} de ${x.plannedTraining} planejados na semana.` });
    }
  }

  if (x.avgMeals < x.mealsPerDay - 1) {
    out.push({
      tone: 'info',
      icon: 'restaurant',
      text: `Você fez em média ${x.avgMeals.toFixed(1)} refeições/dia, abaixo das ${x.mealsPerDay} planejadas.`,
    });
  }

  if (x.avgWater && x.avgWater < x.targets.waterMl * 0.7) {
    out.push({ tone: 'warn', icon: 'water', text: `Hidratação abaixo do ideal: ${(x.avgWater / 1000).toFixed(1)} L/dia em média.` });
  }

  const kg = x.netBalance / 7700;
  if (Math.abs(kg) >= 0.05) {
    out.push({
      tone: 'info',
      icon: 'scale',
      text: `Balanço estimado de ${x.netBalance > 0 ? '+' : ''}${Math.round(x.netBalance)} kcal ≈ ${kg > 0 ? '+' : ''}${kg.toFixed(2)} kg na semana.`,
    });
  }
  return out;
}
