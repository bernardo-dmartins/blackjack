import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { LayoutAnimation, Platform, Pressable, StyleSheet, Text, UIManager, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CountUp, MacroRing, ProgressRing } from '@/components/charts';
import { MacroInline } from '@/components/FoodRow';
import { TipsCarousel } from '@/components/RecommendationCard';
import { Card, Fab, FadeIn, IconBadge, IconButton, IconName, PressableScale, Row, Screen, SectionTitle, tap, useTween } from '@/components/ui';
import { notify } from '@/lib/confirm';
import { addDays, friendlyDay, fromKey, startOfWeek, todayKey, weekDays, weekdayShort } from '@/lib/dates';
import { MEAL_ICONS, MEAL_LABELS, MEAL_ORDER, mealForNow } from '@/lib/labels';
import { dayTotals, round } from '@/lib/nutrition';
import { dailyRecommendations } from '@/lib/recommendations';
import type { MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, gradients, radius, space } from '@/theme';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

function defaultMeals(n: number): MealType[] {
  if (n <= 3) return ['cafe', 'almoco', 'jantar'];
  if (n === 4) return ['cafe', 'almoco', 'lanche_tarde', 'jantar'];
  if (n === 5) return ['cafe', 'lanche_manha', 'almoco', 'lanche_tarde', 'jantar'];
  return MEAL_ORDER;
}

const MEAL_COLORS: Record<MealType, string> = {
  cafe: colors.carbs,
  lanche_manha: colors.fiber,
  almoco: colors.accent,
  lanche_tarde: colors.fat,
  jantar: colors.violet,
  ceia: colors.protein,
};

export default function TodayScreen() {
  const { data, targets, addWater, copyMeal } = useStore();
  const [date, setDate] = useState(todayKey());
  const [open, setOpen] = useState<MealType | null>(null);
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 640) - space.lg * 2;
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

  const waterPct = useTween(targets ? Math.min(water / targets.waterMl, 1) : 0, 650, 0);

  if (!profile || !targets) return <Screen>{null}</Screen>;

  const kcalGoal = targets.kcal + (profile.goal === 'ganhar' ? burned : 0);
  const remaining = kcalGoal - totals.kcal;
  const shownMeals = MEAL_ORDER.filter((m) => defaultMeals(profile.mealsPerDay).includes(m) || dayEntries.some((e) => e.meal === m));
  const week = weekDays(startOfWeek(date));

  const addFood = (meal: MealType) => router.push({ pathname: '/add-food', params: { meal, date } });
  const toggle = (m: MealType) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen(open === m ? null : m);
  };
  const copyFromYesterday = (meal: MealType) => {
    const n = copyMeal(addDays(date, -1), meal, date);
    if (!n) notify('Nada para copiar', `Não há itens em "${MEAL_LABELS[meal]}" no dia anterior.`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Screen edges={[]}>
        {/* Cabeçalho */}
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={font.small}>Olá, {profile.name.split(' ')[0] || 'atleta'}</Text>
            <Pressable onPress={() => setDate(todayKey())}>
              <Text style={[font.h1, { textTransform: 'capitalize' }]} numberOfLines={1}>
                {friendlyDay(date)}
              </Text>
            </Pressable>
          </View>
          <IconButton icon="chevron-back" size={18} filled={colors.card} onPress={() => setDate(addDays(date, -1))} label="Dia anterior" />
          <IconButton icon="chevron-forward" size={18} filled={colors.card} onPress={() => setDate(addDays(date, 1))} label="Próximo dia" />
        </Row>

        {/* Semana com mini-anéis */}
        <Row style={{ justifyContent: 'space-between' }} gap={0}>
          {week.map((d) => {
            const sel = d === date;
            const kcal = dayTotals(data.entries, d).kcal;
            return (
              <Pressable
                key={d}
                onPress={() => {
                  tap();
                  setDate(d);
                }}
                style={{ alignItems: 'center', gap: 6, flex: 1 }}
              >
                <Text style={[font.tiny, { fontWeight: '700' }, sel && { color: colors.text }]}>{weekdayShort(d).charAt(0)}</Text>
                <ProgressRing value={kcal} max={targets.kcal} size={38} stroke={3.5} track={sel ? 'rgba(197,240,74,0.25)' : 'rgba(255,255,255,0.08)'}>
                  <View style={[s.dayDot, sel && { backgroundColor: colors.accent }]}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: sel ? colors.accentText : colors.text }}>{fromKey(d).getDate()}</Text>
                  </View>
                </ProgressRing>
              </Pressable>
            );
          })}
        </Row>

        {/* Cartão principal */}
        <FadeIn>
          <Card gradient={gradients.hero} style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.lg }}>
            <ProgressRing value={totals.kcal} max={kcalGoal} size={196} stroke={16} color="#D8FA6B" colorEnd="#7FD13B">
              <CountUp value={Math.abs(round(remaining))} style={[font.display, remaining < 0 && { color: colors.danger }]} />
              <Text style={[font.small, { color: '#C9C6E8' }]}>{remaining < 0 ? 'kcal acima da meta' : 'kcal restantes'}</Text>
            </ProgressRing>
            <Row gap={space.xl}>
              <MiniStat icon="restaurant" label="comido" value={round(totals.kcal)} color={colors.accent} />
              <View style={s.sep} />
              <MiniStat icon="flag" label="meta" value={kcalGoal} color="#C9C6E8" />
              <View style={s.sep} />
              <MiniStat icon="flame" label="treino" value={burned} color={colors.burn} />
            </Row>
            <Row style={{ alignSelf: 'stretch', justifyContent: 'space-around' }} gap={0}>
              <MacroRing label="Proteína" value={totals.protein} target={targets.protein} color={colors.protein} />
              <MacroRing label="Carbo" value={totals.carbs} target={targets.carbs} color={colors.carbs} />
              <MacroRing label="Gordura" value={totals.fat} target={targets.fat} color={colors.fat} />
            </Row>
          </Card>
        </FadeIn>

        {/* Água */}
        <Card style={{ paddingVertical: space.md }}>
          <Row>
            <IconBadge icon="water" color={colors.water} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={font.small}>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{(water / 1000).toFixed(2).replace('.', ',')} L</Text> de{' '}
                {(targets.waterMl / 1000).toFixed(1).replace('.', ',')} L
              </Text>
              <View style={s.waterTrack}>
                <View style={[s.waterFill, { width: `${waterPct * 100}%` }]} />
              </View>
            </View>
            <IconButton icon="remove" size={16} filled={colors.cardAlt} onPress={() => addWater(date, -250)} label="Remover 250 ml de água" />
            <IconButton icon="add" size={16} color="#04202B" filled={colors.water} onPress={() => addWater(date, 250)} label="Adicionar 250 ml de água" />
          </Row>
        </Card>

        {/* Dicas */}
        {recs.length > 0 && (
          <View style={{ gap: space.sm }}>
            <SectionTitle
              title="Para você"
              right={
                <Pressable onPress={() => router.push('/plan')} hitSlop={8}>
                  <Text style={{ color: colors.accent, fontWeight: '700' }}>Meu plano</Text>
                </Pressable>
              }
            />
            <TipsCarousel
              recs={recs.slice(0, 4)}
              width={contentW}
              onPickFood={(id, grams) => router.push({ pathname: '/food/[id]', params: { id, grams: String(grams), date } })}
            />
          </View>
        )}

        {/* Refeições */}
        <SectionTitle title="Refeições" />
        <View style={{ gap: space.sm }}>
          {shownMeals.map((meal) => {
            const items = dayEntries.filter((e) => e.meal === meal);
            const sum = items.reduce((a, e) => a + e.macros.kcal, 0);
            const isOpen = open === meal && items.length > 0;
            return (
              <Card key={meal} style={{ paddingVertical: space.md, gap: 0 }}>
                <Row>
                  <PressableScale onPress={() => (items.length ? toggle(meal) : addFood(meal))} scaleTo={0.98} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <IconBadge icon={MEAL_ICONS[meal] as IconName} color={MEAL_COLORS[meal]} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={font.h3}>{MEAL_LABELS[meal]}</Text>
                      <Text style={font.tiny}>
                        {items.length ? `${items.length} ${items.length > 1 ? 'itens' : 'item'} · ${round(sum)} kcal` : 'Toque para adicionar'}
                      </Text>
                    </View>
                    {items.length > 0 && <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.faint} />}
                  </PressableScale>
                  {!items.length && (
                    <IconButton icon="copy-outline" color={colors.muted} size={18} onPress={() => copyFromYesterday(meal)} label="Copiar do dia anterior" />
                  )}
                  <IconButton icon="add" size={20} color={colors.accent} filled={colors.cardAlt} onPress={() => addFood(meal)} label={`Adicionar em ${MEAL_LABELS[meal]}`} />
                </Row>
                {isOpen &&
                  items.map((e) => (
                    <Pressable
                      key={e.id}
                      onPress={() => router.push({ pathname: '/entry/[id]', params: { id: e.id } })}
                      style={({ pressed }) => [s.entry, pressed && { opacity: 0.6 }]}
                    >
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={font.body} numberOfLines={1}>
                          {e.food.name}
                        </Text>
                        <MacroInline m={e.macros} compact />
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[font.body, { fontWeight: '800' }]}>{round(e.macros.kcal)}</Text>
                        <Text style={font.tiny}>{e.grams} g</Text>
                      </View>
                    </Pressable>
                  ))}
              </Card>
            );
          })}
          {MEAL_ORDER.some((m) => !shownMeals.includes(m)) && (
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              {MEAL_ORDER.filter((m) => !shownMeals.includes(m)).map((m) => (
                <PressableScale key={m} onPress={() => addFood(m)} scaleTo={0.94} style={s.ghostChip}>
                  <Ionicons name="add" size={14} color={colors.muted} />
                  <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 13 }}>{MEAL_LABELS[m]}</Text>
                </PressableScale>
              ))}
            </Row>
          )}
        </View>
      </Screen>
      <Fab label="Adicionar alimento" onPress={() => addFood(isToday ? mealForNow() : 'almoco')} />
    </SafeAreaView>
  );
}

function MiniStat({ icon, label, value, color }: { icon: IconName; label: string; value: number; color: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Row gap={4}>
        <Ionicons name={icon} size={12} color={color} />
        <CountUp value={value} style={{ color: colors.text, fontWeight: '800', fontSize: 16 }} />
      </Row>
      <Text style={{ color: '#A9A6C8', fontSize: 11 }}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  dayDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sep: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.12)' },
  waterTrack: { height: 8, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' },
  waterFill: { height: '100%', backgroundColor: colors.water, borderRadius: radius.pill },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 9,
    marginTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  ghostChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
});
