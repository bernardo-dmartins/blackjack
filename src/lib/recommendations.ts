import { LOCAL_FOODS, fitsRestrictions } from './localFoods';
import { GOAL_LABELS, MEAL_LABELS, MEAL_ORDER, RESTRICTION_LABELS, TRAINING_LABELS } from './labels';
import {
  baseExpenditure,
  bmi,
  bmiLabel,
  bmr,
  calculateTargets,
  plannedTrainingKcalPerDay,
  round,
} from './nutrition';
import type { Food, MacroTargets, Macros, MealType, Profile, Workout } from './types';

export type Tone = 'good' | 'warn' | 'info';

export interface FoodSuggestion {
  food: Food;
  grams: number;
  label: string;
}

export interface Recommendation {
  id: string;
  icon: string;
  tone: Tone;
  title: string;
  text: string;
  suggestions?: FoodSuggestion[];
}

const ENDURANCE = ['corrida', 'ciclismo', 'natacao', 'futebol', 'caminhada'];
const STRENGTH = ['musculacao', 'crossfit', 'funcional', 'lutas'];

/** Sugere alimentos para cobrir um macro, respeitando as restrições da ficha */
export function suggestFoodsFor(
  macro: 'protein' | 'carbs' | 'fiber' | 'fat',
  amount: number,
  profile: Profile,
  max = 3,
): FoodSuggestion[] {
  const candidates = LOCAL_FOODS.filter(
    (f) =>
      fitsRestrictions(f, profile.restrictions) &&
      f.per100g[macro] > 0 &&
      !(f.tags ?? []).some((t) => ['doce', 'alcool', 'bebida', 'fritura', 'prato'].includes(t)) &&
      (macro !== 'fiber' ||
        ((f.tags ?? []).some((t) => ['fruta', 'vegetal', 'leguminosa', 'carbo'].includes(t)) &&
          !(f.tags ?? []).includes('carne'))) &&
      f.servingG,
  );
  const cap = { protein: 40, carbs: 60, fat: 15, fiber: 10 }[macro];
  const target = Math.min(Math.max(amount, cap / 2), cap);
  // quanto do macro cabe em até 2,5 porções do alimento
  const reach = (f: Food) => (f.per100g[macro] * (f.servingG ?? 100) * 2.5) / 100;
  // proteína/gordura: prioriza densidade (macro por kcal); carbo/fibra: quanto entrega por porção
  const ranked = candidates
    .map((f) => ({
      f,
      score:
        macro === 'protein' || macro === 'fat'
          ? f.per100g[macro] / Math.max(f.per100g.kcal, 1)
          : reach(f),
    }))
    .filter(({ f }) => reach(f) >= target * 0.4)
    .sort((a, b) => b.score - a.score);

  const picked: FoodSuggestion[] = [];
  const usedTags = new Set<string>();
  for (const { f } of ranked) {
    if (picked.length >= max) break;
    const key = (f.tags ?? []).find((t) => ['peixe', 'laticinio', 'ovo', 'leguminosa', 'suplemento', 'fruta', 'vegetal'].includes(t)) ?? f.id;
    if (usedTags.has(key)) continue;
    usedTags.add(key);
    const serving = f.servingG ?? 100;
    let grams = (target / f.per100g[macro]) * 100;
    grams = Math.max(Math.min(grams, serving * 2.5), serving * 0.5);
    grams = Math.round(grams / 5) * 5;
    const got = round((f.per100g[macro] * grams) / 100);
    picked.push({ food: f, grams, label: `${grams} g ≈ ${got} g de ${MACRO_NAMES[macro]}` });
  }
  return picked;
}

const MACRO_NAMES = { protein: 'proteína', carbs: 'carboidrato', fiber: 'fibra', fat: 'gordura' };

/** Recomendações contextuais para o dia */
export function dailyRecommendations(args: {
  profile: Profile;
  targets: MacroTargets;
  totals: Macros;
  workouts: Workout[];
  waterMl: number;
  mealsLogged: MealType[];
  isToday: boolean;
  now?: Date;
}): Recommendation[] {
  const { profile, targets, totals, workouts, waterMl, mealsLogged, isToday } = args;
  const now = args.now ?? new Date();
  const hour = isToday ? now.getHours() : 23;
  const recs: Recommendation[] = [];
  const dayProgress = Math.min(Math.max((hour - 7) / 14, 0.1), 1); // 7h → 21h

  const remaining = {
    kcal: targets.kcal - totals.kcal,
    protein: targets.protein - totals.protein,
    carbs: targets.carbs - totals.carbs,
    fat: targets.fat - totals.fat,
    fiber: targets.fiber - totals.fiber,
  };

  if (isToday && !mealsLogged.length && hour >= 10) {
    recs.push({
      id: 'log',
      icon: 'create',
      tone: 'info',
      title: 'Nenhuma refeição registrada',
      text: 'Registre o que você já comeu hoje para receber recomendações mais precisas.',
    });
  }

  const workoutKcal = workouts.reduce((a, w) => a + w.kcal, 0);
  if (workouts.length) {
    const post = profile.weightKg * 0.3;
    recs.push({
      id: 'post-workout',
      icon: 'fitness',
      tone: 'good',
      title: `Treino registrado (−${workoutKcal} kcal)`,
      text:
        `Na refeição pós-treino, busque ~${round(post)} g de proteína` +
        (workouts.some((w) => ENDURANCE.includes(w.type) || w.durationMin >= 60)
          ? ' e carboidratos para repor o glicogênio (arroz, batata, frutas).'
          : ' acompanhada de uma fonte de carboidrato.') +
        (profile.goal === 'ganhar' ? ' Seu gasto extra de hoje pode ser compensado com um lanche a mais.' : ''),
    });
  }

  if (remaining.protein > 15 && (totals.protein < targets.protein * dayProgress || hour >= 17)) {
    recs.push({
      id: 'protein',
      icon: 'egg',
      tone: 'warn',
      title: `Faltam ${round(remaining.protein)} g de proteína`,
      text:
        hour >= 19
          ? 'Ainda dá tempo de bater a meta no jantar ou na ceia:'
          : `Distribua em ${Math.max(profile.mealsPerDay - mealsLogged.length, 1)} refeição(ões). Opções práticas:`,
      suggestions: suggestFoodsFor('protein', remaining.protein, profile),
    });
  } else if (totals.protein >= targets.protein * 0.95) {
    recs.push({
      id: 'protein-ok',
      icon: 'checkmark-circle',
      tone: 'good',
      title: 'Meta de proteína batida!',
      text: 'Excelente para preservar e construir massa muscular.',
    });
  }

  if (remaining.kcal < -targets.kcal * 0.1) {
    recs.push({
      id: 'over',
      icon: 'alert-circle',
      tone: 'warn',
      title: `${round(-remaining.kcal)} kcal acima da meta`,
      text:
        profile.goal === 'ganhar'
          ? 'Um pequeno excedente é ok para ganho de massa, mas cuidado com excessos frequentes.'
          : 'Sem culpa: compense levemente nos próximos dias, priorizando proteínas magras e vegetais.',
    });
  } else if (isToday && hour >= 20 && remaining.kcal > targets.kcal * 0.35) {
    recs.push({
      id: 'under',
      icon: 'warning',
      tone: 'warn',
      title: `Ainda faltam ${round(remaining.kcal)} kcal`,
      text:
        profile.goal === 'perder'
          ? 'Déficits muito grandes prejudicam a massa muscular e a energia nos treinos. Faça uma ceia com proteína.'
          : 'Comer pouco atrapalha seus resultados. Que tal uma refeição completa ou um lanche calórico?',
      suggestions:
        profile.goal === 'perder' ? undefined : suggestFoodsFor('fat', 15, profile, 2).concat(suggestFoodsFor('carbs', 40, profile, 1)),
    });
  }

  if (remaining.fat < -targets.fat * 0.2) {
    recs.push({
      id: 'fat',
      icon: 'water-outline',
      tone: 'info',
      title: 'Gorduras acima da meta',
      text: 'Reduza óleos, frituras e molhos nas próximas refeições.',
    });
  }

  if ((hour >= 17 || !isToday) && totals.fiber < targets.fiber * 0.5 && mealsLogged.length) {
    recs.push({
      id: 'fiber',
      icon: 'leaf',
      tone: 'info',
      title: `Fibras: ${round(totals.fiber)} de ${targets.fiber} g`,
      text: 'Inclua salada, legumes, feijão ou uma fruta. Fibras ajudam na saciedade e no intestino.',
      suggestions: suggestFoodsFor('fiber', remaining.fiber, profile, 3),
    });
  }

  if (isToday && hour >= 14 && waterMl < targets.waterMl * dayProgress * 0.7) {
    recs.push({
      id: 'water',
      icon: 'water',
      tone: 'warn',
      title: 'Beba mais água',
      text: `Você registrou ${(waterMl / 1000).toFixed(1)} L de ${(targets.waterMl / 1000).toFixed(1)} L hoje.`,
    });
  }

  if (!recs.length) {
    recs.push({
      id: 'ok',
      icon: 'sparkles',
      tone: 'good',
      title: 'Tudo no caminho certo',
      text: 'Continue registrando suas refeições — seus macros estão equilibrados.',
    });
  }
  return recs;
}

export interface PlanSection {
  title: string;
  icon: string;
  items: string[];
}

/** Plano personalizado baseado na ficha técnica */
export function buildPlan(profile: Profile): { targets: MacroTargets; sections: PlanSection[] } {
  const targets = calculateTargets(profile);
  const sections: PlanSection[] = [];
  const tmb = round(bmr(profile));
  const base = round(baseExpenditure(profile));
  const train = round(plannedTrainingKcalPerDay(profile));
  const total = base + train;
  const imc = bmi(profile);

  sections.push({
    title: 'Como suas metas foram calculadas',
    icon: 'calculator',
    items: [
      `Taxa metabólica basal (TMB): ${tmb} kcal — ${profile.bodyFatPct ? 'fórmula de Katch-McArdle (usa seu % de gordura)' : 'fórmula de Mifflin-St Jeor'}.`,
      `Gasto do dia a dia (sem treino): ${base} kcal.`,
      `Treinos (${profile.trainingDaysPerWeek}x/semana, ${profile.trainingMinutes} min): +${train} kcal/dia em média.`,
      `Gasto total estimado: ${total} kcal/dia.`,
      `Objetivo "${GOAL_LABELS[profile.goal].label}": meta de ${targets.kcal} kcal/dia (${targets.kcal - total >= 0 ? '+' : ''}${targets.kcal - total} kcal).`,
      `Proteína ${targets.protein} g (${(targets.protein / profile.weightKg).toFixed(1)} g/kg) · Carboidratos ${targets.carbs} g · Gorduras ${targets.fat} g · Fibras ${targets.fiber} g.`,
      `IMC ${imc.toFixed(1)} (${bmiLabel(imc)}).`,
    ],
  });

  const meals = Math.max(profile.mealsPerDay, 1);
  const mealTypes: MealType[] =
    meals <= 3
      ? ['cafe', 'almoco', 'jantar']
      : meals === 4
        ? ['cafe', 'almoco', 'lanche_tarde', 'jantar']
        : meals === 5
          ? ['cafe', 'lanche_manha', 'almoco', 'lanche_tarde', 'jantar']
          : MEAL_ORDER;
  const weights: Record<MealType, number> = {
    cafe: 0.22,
    lanche_manha: 0.1,
    almoco: 0.3,
    lanche_tarde: 0.13,
    jantar: 0.25,
    ceia: 0.08,
  };
  const wsum = mealTypes.reduce((a, m) => a + weights[m], 0);
  sections.push({
    title: `Distribuição em ${mealTypes.length} refeições`,
    icon: 'restaurant',
    items: mealTypes.map((m) => {
      const share = weights[m] / wsum;
      return `${MEAL_LABELS[m]}: ~${round((targets.kcal * share) / 10) * 10} kcal · ${round(targets.protein * share)} g proteína`;
    }),
  });

  const goalItems: string[] = [];
  if (profile.goal === 'perder') {
    goalItems.push(
      'Ritmo saudável: perder 0,5% a 1% do peso por semana.',
      'Mantenha a proteína alta para preservar massa muscular durante o déficit.',
      'Priorize alimentos volumosos e pouco calóricos (vegetais, frutas, proteínas magras).',
    );
    if (profile.targetWeightKg && profile.targetWeightKg < profile.weightKg) {
      const diff = profile.weightKg - profile.targetWeightKg;
      const weeks = Math.ceil(diff / (profile.weightKg * 0.0075));
      goalItems.push(`Para chegar a ${profile.targetWeightKg} kg (−${diff.toFixed(1)} kg): cerca de ${weeks} semanas em ritmo moderado.`);
    }
  } else if (profile.goal === 'ganhar') {
    goalItems.push(
      'Superávit leve (~10%) minimiza o ganho de gordura.',
      'Ganho ideal: cerca de 0,25% a 0,5% do peso por semana.',
      'Se o peso não subir em 2 semanas, aumente ~150 kcal/dia.',
    );
    if (profile.targetWeightKg && profile.targetWeightKg > profile.weightKg) {
      const diff = profile.targetWeightKg - profile.weightKg;
      const weeks = Math.ceil(diff / (profile.weightKg * 0.004));
      goalItems.push(`Para chegar a ${profile.targetWeightKg} kg (+${diff.toFixed(1)} kg): cerca de ${weeks} semanas.`);
    }
  } else if (profile.goal === 'recomposicao') {
    goalItems.push(
      'Déficit pequeno + proteína alta + treino de força consistente.',
      'Acompanhe medidas e fotos, não só a balança — o peso pode ficar estável.',
    );
  } else {
    goalItems.push('Mantenha as calorias próximas da meta e ajuste se o peso variar mais de 1 kg em 2 semanas.');
  }
  sections.push({ title: `Objetivo: ${GOAL_LABELS[profile.goal].label}`, icon: 'flag', items: goalItems });

  const trainItems: string[] = [];
  const types = profile.trainingTypes;
  if (types.some((t) => STRENGTH.includes(t))) {
    trainItems.push(
      `Força (${types.filter((t) => STRENGTH.includes(t)).map((t) => TRAINING_LABELS[t]).join(', ')}): ~${round(profile.weightKg * 0.3)}–${round(profile.weightKg * 0.4)} g de proteína por refeição, 4+ vezes ao dia.`,
      'Pré-treino (1–2 h antes): carboidrato + proteína leve (ex.: pão com ovos, banana com whey).',
    );
  }
  if (types.some((t) => ENDURANCE.includes(t))) {
    trainItems.push(
      'Aeróbicos: priorize carboidratos antes de treinos longos ou intensos.',
      'Treinos acima de 60–90 min: hidrate com eletrólitos e considere 30–60 g de carboidrato por hora.',
    );
  }
  trainItems.push('Pós-treino: refeição com proteína e carboidrato em até 2 h.');
  if (profile.trainingDaysPerWeek < 3) {
    trainItems.push('Treinar 3+ vezes por semana acelera seus resultados e melhora a saúde metabólica.');
  }
  sections.push({ title: 'Treino e alimentação', icon: 'barbell', items: trainItems });

  sections.push({
    title: 'Hidratação',
    icon: 'water',
    items: [
      `Meta: ${(targets.waterMl / 1000).toFixed(1)} L de água por dia (≈ ${Math.round(targets.waterMl / 250)} copos).`,
      'Nos dias de treino, beba 400–600 ml extras por hora de exercício.',
    ],
  });

  if (profile.restrictions.length) {
    const items: string[] = [];
    if (profile.restrictions.includes('vegano')) {
      items.push(
        'Combine leguminosas (feijão, lentilha, grão-de-bico) com cereais para proteína completa.',
        'Fique atento à vitamina B12 — converse com um profissional sobre suplementação.',
        'Tofu, proteína de soja e proteína vegetal em pó ajudam a bater a meta.',
      );
    } else if (profile.restrictions.includes('vegetariano')) {
      items.push('Ovos, laticínios e leguminosas são ótimas fontes de proteína.');
    }
    if (profile.restrictions.includes('sem_lactose')) {
      items.push('Use versões zero lactose ou whey isolado; garanta cálcio (vegetais verde-escuros, bebidas fortificadas).');
    }
    if (profile.restrictions.includes('sem_gluten')) {
      items.push('Troque pães e massas por arroz, batatas, mandioca, tapioca e quinoa.');
    }
    sections.push({
      title: `Restrições: ${profile.restrictions.map((r) => RESTRICTION_LABELS[r]).join(', ')}`,
      icon: 'shield-checkmark',
      items,
    });
  }

  const pFoods = suggestFoodsFor('protein', 30, profile, 5).map((s) => `${s.food.name} — ${s.label}`);
  sections.push({ title: 'Boas fontes de proteína para você', icon: 'egg', items: pFoods });

  return { targets, sections };
}
