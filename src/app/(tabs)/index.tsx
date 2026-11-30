import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { notify } from '@/lib/confirm';
import { MacroInline } from '@/components/FoodRow';
import { MacroBar, ProgressRing } from '@/components/charts';
import { RecommendationCard } from '@/components/RecommendationCard';
import { Button, Card, IconButton, IconName, Row, Screen, SectionTitle, Stat, tap } from '@/components/ui';
import { addDays, friendlyDay, startOfWeek, todayKey, weekDays, weekdayShort, fromKey } from '@/lib/dates';
import { MEAL_ICONS, MEAL_LABELS, MEAL_ORDER, TRAINING_LABELS } from '@/lib/labels';
import { dayTotals, round } from '@/lib/nutrition';
import { dailyRecommendations } from '@/lib/recommendations';
import type { MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';

function defaultMeals(n: number): MealType[] {
  if (n <= 3) return ['cafe', 'almoco', 'jantar'];
  if (n === 4) return ['cafe', 'almoco', 'lanche_tarde', 'jantar'];
  if (n === 5) return ['cafe', 'lanche_manha', 'almoco', 'lanche_tarde', 'jantar'];
  return MEAL_ORDER;
}

export default function TodayScreen() {
  const { data, targets, addWater, copyMeal } = useStore();
  const [date, setDate] = useState(todayKey());
  const profile = data.profile;

  const dayEntries = useMemo(() => data.entries.filter((e) => e.date === date), [data.entries, date]);
  const totals = useMemo(() => dayTotals(data.entries, date), [data.entries, date]);
  const workouts = useMemo(() => data.workouts.filter((w) => w.date === date), [data.workouts, date]);
  const burned = workouts.reduce((a, w) => a + w.kcal, 0);
  const water = data.water[date] ?? 0;
  const isToday = date === todayKey();

  const recs = useMemo(() => {
    if (!profile || !targets) return [];
    return dailyRecommendations({
      profile,
      targets,
      totals,
      workouts,
      waterMl: water,
      mealsLogged: Array.from(new Set(dayEntries.map((e) => e.meal))),
      isToday,
    });
  }, [profile, targets, totals, workouts, water, dayEntries, isToday]);

  if (!profile || !targets) return <Screen>{null}</Screen>;

  const kcalGoal = targets.kcal + (profile.goal === 'ganhar' ? burned : 0);
  const remaining = kcalGoal - totals.kcal;

  const shownMeals = MEAL_ORDER.filter(
    (m) => defaultMeals(profile.mealsPerDay).includes(m) || dayEntries.some((e) => e.meal === m),
  );

  const week = weekDays(startOfWeek(date));

  const addFood = (meal: MealType) => router.push({ pathname: '/add-food', params: { meal, date } });

  const copyFromYesterday = (meal: MealType) => {
    const n = copyMeal(addDays(date, -1), meal, date);
    if (!n) notify('Nada para copiar', `Não há itens em "${MEAL_LABELS[meal]}" no dia anterior.`);
  };

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Text style={font.small}>Olá, {profile.name.split(' ')[0] || 'atleta'} 👋</Text>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton icon="chevron-back" onPress={() => setDate(addDays(date, -1))} label="Dia anterior" />
          <Pressable onPress={() => setDate(todayKey())}>
            <Text style={[font.h2, { textTransform: 'capitalize' }]}>{friendlyDay(date)}</Text>
          </Pressable>
          <IconButton icon="chevron-forward" onPress={() => setDate(addDays(date, 1))} label="Próximo dia" />
        </Row>
      </View>

      <Row style={{ justifyContent: 'space-between' }} gap={4}>
        {week.map((d) => {
          const sel = d === date;
          const has = data.entries.some((e) => e.date === d);
          return (
            <Pressable
              key={d}
              onPress={() => {
                tap();
                setDate(d);
              }}
              style={[s.dayPill, sel && s.dayPillSel]}
            >
              <Text style={[font.tiny, sel && { color: '#0B1A13', fontWeight: '700' }]}>{weekdayShort(d)}</Text>
              <Text style={[font.h3, { fontSize: 15 }, sel && { color: '#0B1A13' }]}>{fromKey(d).getDate()}</Text>
              <View style={[s.dot, { backgroundColor: has ? (sel ? '#0B1A13' : colors.accent) : 'transparent' }]} />
            </Pressable>
          );
        })}
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <ProgressRing value={totals.kcal} max={kcalGoal}>
            <Text style={[font.h1, { color: remaining < 0 ? colors.danger : colors.text }]}>
              {Math.abs(round(remaining))}
            </Text>
            <Text style={font.small}>{remaining < 0 ? 'kcal acima' : 'kcal restantes'}</Text>
          </ProgressRing>
          <View style={{ gap: space.md, flex: 1, paddingLeft: space.lg }}>
            <Stat label="Meta" value={kcalGoal} unit="kcal" icon="flag" color={colors.text} />
            <Stat label="Consumido" value={round(totals.kcal)} unit="kcal" icon="restaurant" color={colors.kcal} />
            <Stat label="Gasto em treinos" value={burned} unit="kcal" icon="flame" color={colors.burn} />
          </View>
        </Row>
        <Row gap={space.md}>
          <MacroBar label="Proteína" value={totals.protein} target={targets.protein} color={colors.protein} />
          <MacroBar label="Carbo" value={totals.carbs} target={targets.carbs} color={colors.carbs} />
        </Row>
        <Row gap={space.md}>
          <MacroBar label="Gordura" value={totals.fat} target={targets.fat} color={colors.fat} />
          <MacroBar label="Fibras" value={totals.fiber} target={targets.fiber} color={colors.fiber} />
        </Row>
      </Card>

      <Card style={{ gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Ionicons name="water" size={18} color={colors.water} />
            <Text style={font.h3}>Água</Text>
          </Row>
          <Text style={font.small}>
            <Text style={{ color: colors.water, fontWeight: '700' }}>{(water / 1000).toFixed(2)} L</Text> /{' '}
            {(targets.waterMl / 1000).toFixed(1)} L
          </Text>
        </Row>
        <View style={s.waterTrack}>
          <View style={[s.waterFill, { width: `${Math.min(water / targets.waterMl, 1) * 100}%` }]} />
        </View>
        <Row gap={8}>
          <Button small variant="secondary" title="−250" onPress={() => addWater(date, -250)} />
          <Button small variant="secondary" title="+250 ml" icon="add" onPress={() => addWater(date, 250)} style={{ flex: 1 }} />
          <Button small variant="secondary" title="+500 ml" icon="add" onPress={() => addWater(date, 500)} style={{ flex: 1 }} />
        </Row>
      </Card>

      {recs.length > 0 && (
        <View style={{ gap: space.sm }}>
          <SectionTitle
            title="Recomendações"
            right={<Button small variant="ghost" title="Meu plano" icon="sparkles" onPress={() => router.push('/plan')} />}
          />
          {recs.slice(0, 3).map((r) => (
            <RecommendationCard
              key={r.id}
              rec={r}
              onPickFood={(id, grams) =>
                router.push({ pathname: '/food/[id]', params: { id, grams: String(grams), date } })
              }
            />
          ))}
        </View>
      )}

      <SectionTitle title="Refeições" right={<Text style={font.small}>{dayEntries.length} itens</Text>} />
      {shownMeals.map((meal) => {
        const items = dayEntries.filter((e) => e.meal === meal);
        const sum = items.reduce((a, e) => a + e.macros.kcal, 0);
        return (
          <Card key={meal} style={{ gap: 0, paddingVertical: space.md }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row gap={10} style={{ flex: 1 }}>
                <View style={s.mealIcon}>
                  <Ionicons name={MEAL_ICONS[meal] as IconName} size={16} color={colors.accent} />
                </View>
                <View>
                  <Text style={font.h3}>{MEAL_LABELS[meal]}</Text>
                  <Text style={font.tiny}>{items.length ? `${round(sum)} kcal` : 'Nada registrado'}</Text>
                </View>
              </Row>
              {!items.length && (
                <IconButton icon="copy-outline" color={colors.muted} size={20} onPress={() => copyFromYesterday(meal)} label="Copiar do dia anterior" />
              )}
              <IconButton icon="add-circle" color={colors.accent} size={30} onPress={() => addFood(meal)} label={`Adicionar em ${MEAL_LABELS[meal]}`} />
            </Row>
            {items.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => router.push({ pathname: '/entry/[id]', params: { id: e.id } })}
                style={({ pressed }) => [s.entry, pressed && { opacity: 0.6 }]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={font.body} numberOfLines={1}>
                    {e.food.name}
                  </Text>
                  <Text style={font.tiny}>{e.grams} g</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Text style={[font.body, { fontWeight: '700' }]}>{round(e.macros.kcal)} kcal</Text>
                  <MacroInline m={e.macros} compact />
                </View>
              </Pressable>
            ))}
          </Card>
        );
      })}

      {MEAL_ORDER.some((m) => !shownMeals.includes(m)) && (
        <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
          {MEAL_ORDER.filter((m) => !shownMeals.includes(m)).map((m) => (
            <Button key={m} small variant="secondary" icon="add" title={MEAL_LABELS[m]} onPress={() => addFood(m)} />
          ))}
        </ScrollView>
      )}

      <Card onPress={() => router.push('/workouts')}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Ionicons name="barbell" size={18} color={colors.burn} />
            <Text style={font.h3}>Treinos do dia</Text>
          </Row>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
        {workouts.length ? (
          workouts.map((w) => (
            <Text key={w.id} style={font.small}>
              {TRAINING_LABELS[w.type]} · {w.durationMin} min · <Text style={{ color: colors.burn }}>{w.kcal} kcal</Text>
            </Text>
          ))
        ) : (
          <Text style={font.small}>Nenhum treino registrado. Toque para adicionar.</Text>
        )}
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  dayPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  dayPillSel: { backgroundColor: colors.accent, borderColor: colors.accent },
  dot: { width: 5, height: 5, borderRadius: 3 },
  waterTrack: { height: 10, borderRadius: radius.pill, backgroundColor: colors.cardAlt, overflow: 'hidden' },
  waterFill: { height: '100%', backgroundColor: colors.water, borderRadius: radius.pill },
  mealIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginTop: 8,
  },
});
