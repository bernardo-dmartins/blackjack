import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, LayoutAnimation, Platform, Pressable, StyleSheet, Text, UIManager, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CountUp, ProgressRing } from '@/components/charts';
import { TipsCarousel } from '@/components/RecommendationCard';
import { Card, Fab, FadeIn, IconBadge, IconButton, IconName, PressableScale, Row, Screen, SectionTitle, tap, useTween } from '@/components/ui';
import { num } from '@/lib/format';
import { addDays, friendlyDay, fromKey, startOfWeek, todayKey, weekDays, weekdayShort } from '@/lib/dates';
import { MEAL_ICONS, MEAL_LABELS, MEAL_ORDER, mealForNow, TRAINING_LABELS } from '@/lib/labels';
import { dayTotals, round, sumMacros, workoutKcal } from '@/lib/nutrition';
import { dailyRecommendations } from '@/lib/recommendations';
import type { Macros, MealType } from '@/lib/types';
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

type Toast = { text: string; undo?: () => void; action?: { label: string; onPress: () => void } };

export default function TodayScreen() {
  const { data, targets, addWater, copyMeal, addWorkout, removeWorkout } = useStore();
  const [date, setDate] = useState(todayKey());
  const [open, setOpen] = useState<MealType | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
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

  if (!profile || !targets) return <Screen>{null}</Screen>;

  // Para quem quer ganhar massa, o treino do dia é somado à meta (come-se de volta o que gastou).
  // Nos outros objetivos, a meta já considera a rotina de treinos da ficha.
  const addsBack = profile.goal === 'ganhar';
  const kcalGoal = targets.kcal + (addsBack ? burned : 0);
  const remaining = kcalGoal - totals.kcal;
  const pct = kcalGoal > 0 ? Math.round((totals.kcal / kcalGoal) * 100) : 0;
  const shownMeals = MEAL_ORDER.filter((m) => defaultMeals(profile.mealsPerDay).includes(m) || dayEntries.some((e) => e.meal === m));
  const week = weekDays(startOfWeek(date));
  const yesterday = addDays(date, -1);

  const addFood = (meal: MealType) => router.push({ pathname: '/add-food', params: { meal, date } });
  const toggle = (m: MealType) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen(open === m ? null : m);
  };

  const quickWater = () => {
    addWater(date, 250);
    setToast({ text: '+250 ml de água registrados', undo: () => addWater(date, -250) });
  };

  const quickWorkout = () => {
    const type = profile.trainingTypes[0];
    if (!type) {
      router.push('/add-workout');
      return;
    }
    const kcal = workoutKcal(type, profile.trainingMinutes, profile.trainingIntensity, profile.weightKg);
    const w = addWorkout({ date, type, durationMin: profile.trainingMinutes, intensity: profile.trainingIntensity, kcal });
    setToast({
      text: `Treino registrado · ${kcal} kcal`,
      undo: () => removeWorkout(w.id),
      action: { label: 'Editar', onPress: () => router.push('/add-workout') },
    });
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

        {/* Semana */}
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

        {/* Ações rápidas */}
        <Row gap={8}>
          <QuickAction icon="restaurant" label="Comi algo" color={colors.accent} onPress={() => addFood(isToday ? mealForNow() : 'almoco')} />
          <QuickAction icon="barbell" label="Treinei" color={colors.burn} onPress={quickWorkout} />
          <QuickAction icon="water" label="Bebi água" color={colors.water} onPress={quickWater} />
        </Row>

        {/* Resumo do dia */}
        <FadeIn>
          <Card gradient={gradients.hero} style={{ gap: space.lg }}>
            <Row gap={space.lg}>
              <ProgressRing value={totals.kcal} max={kcalGoal} size={112} stroke={12} color="#D8FA6B" colorEnd="#7FD13B">
                <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{pct}%</Text>
                <Text style={{ color: '#A9A6C8', fontSize: 10 }}>da meta</Text>
              </ProgressRing>
              <View style={{ flex: 1 }}>
                <Text style={[font.small, { color: '#C9C6E8' }]}>{remaining >= 0 ? 'Você ainda pode comer' : 'Você passou da meta em'}</Text>
                <Row gap={6} style={{ alignItems: 'baseline' }}>
                  <CountUp value={Math.abs(round(remaining))} style={{ fontSize: 40, fontWeight: '800', letterSpacing: -1, color: remaining < 0 ? colors.fat : colors.text }} />
                  <Text style={[font.h3, { color: '#C9C6E8' }]}>kcal</Text>
                </Row>
              </View>
            </Row>

            {/* Conta: meta (+ treino) − comido = restam */}
            <View style={s.equation}>
              <EqItem label="Meta" value={targets.kcal} />
              {addsBack && (
                <>
                  <Text style={s.op}>+</Text>
                  <EqItem label="Treino" value={burned} color={colors.burn} />
                </>
              )}
              <Text style={s.op}>−</Text>
              <EqItem label="Comido" value={round(totals.kcal)} color={colors.accent} />
              <Text style={s.op}>=</Text>
              <EqItem label={remaining >= 0 ? 'Restam' : 'Passou'} value={Math.abs(round(remaining))} color={remaining >= 0 ? colors.text : colors.fat} />
            </View>

            <View style={{ gap: 12 }}>
              <MacroProgress label="Proteína" value={totals.protein} target={targets.protein} color={colors.protein} />
              <MacroProgress label="Carboidrato" value={totals.carbs} target={targets.carbs} color={colors.carbs} />
              <MacroProgress label="Gordura" value={totals.fat} target={targets.fat} color={colors.fat} />
            </View>
          </Card>
        </FadeIn>

        {/* Água e treino do dia */}
        <Row gap={space.sm} style={{ alignItems: 'stretch' }}>
          <WaterCard water={water} target={targets.waterMl} onAdd={() => addWater(date, 250)} onRemove={() => addWater(date, -250)} />
          <Card style={{ flex: 1, paddingVertical: space.md, gap: 6 }} onPress={() => (workouts.length ? router.push('/workouts') : quickWorkout())}>
            <Row gap={8}>
              <Ionicons name="flame" size={16} color={colors.burn} />
              <Text style={[font.small, { color: colors.text, fontWeight: '700' }]}>Treino</Text>
            </Row>
            {workouts.length ? (
              <>
                <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>
                  {burned} <Text style={font.small}>kcal</Text>
                </Text>
                <Text style={font.tiny} numberOfLines={1}>
                  {workouts.map((w) => `${TRAINING_LABELS[w.type]} ${w.durationMin} min`).join(' + ')}
                </Text>
              </>
            ) : (
              <>
                <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '700' }}>Não registrado</Text>
                <Text style={[font.tiny, { color: colors.burn }]}>Toque para registrar</Text>
              </>
            )}
          </Card>
        </Row>

        {/* Refeições */}
        <SectionTitle title="Refeições" right={<Text style={font.small}>{num(totals.kcal)} kcal no dia</Text>} />
        <View style={{ gap: space.sm }}>
          {shownMeals.map((meal) => {
            const items = dayEntries.filter((e) => e.meal === meal);
            const m = sumMacros(items.map((e) => e.macros));
            const isOpen = open === meal && items.length > 0;
            const canRepeat = !items.length && data.entries.some((e) => e.date === yesterday && e.meal === meal);
            return (
              <Card key={meal} style={{ paddingVertical: space.md, gap: 10 }}>
                <Row>
                  <PressableScale
                    onPress={() => (items.length ? toggle(meal) : addFood(meal))}
                    scaleTo={0.98}
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}
                    accessibilityLabel={`${MEAL_LABELS[meal]}${items.length ? ', ver itens' : ', adicionar'}`}
                  >
                    <IconBadge icon={MEAL_ICONS[meal] as IconName} color={MEAL_COLORS[meal]} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={font.h3}>{MEAL_LABELS[meal]}</Text>
                      <Text style={font.tiny}>
                        {items.length ? `${items.length} ${items.length > 1 ? 'alimentos' : 'alimento'} · ${isOpen ? 'toque para fechar' : 'toque para ver'}` : 'Nada registrado'}
                      </Text>
                    </View>
                    {items.length > 0 && (
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{num(m.kcal)}</Text>
                        <Text style={font.tiny}>kcal</Text>
                      </View>
                    )}
                  </PressableScale>
                  <IconButton icon="add" size={20} color={colors.accent} filled={colors.cardAlt} onPress={() => addFood(meal)} label={`Adicionar em ${MEAL_LABELS[meal]}`} />
                </Row>

                {items.length > 0 && <MacroChips m={m} />}

                {canRepeat && (
                  <PressableScale onPress={() => copyMeal(yesterday, meal, date)} scaleTo={0.96} style={s.repeat}>
                    <Ionicons name="refresh" size={14} color={colors.accent} />
                    <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>Repetir o de ontem</Text>
                  </PressableScale>
                )}

                {isOpen && (
                  <View>
                    {items.map((e) => (
                      <Pressable
                        key={e.id}
                        onPress={() => router.push({ pathname: '/entry/[id]', params: { id: e.id } })}
                        style={({ pressed }) => [s.entry, pressed && { opacity: 0.6 }]}
                        accessibilityLabel={`Editar ${e.food.name}`}
                      >
                        <View style={{ flex: 1, gap: 3 }}>
                          <Text style={[font.body, { fontWeight: '600' }]} numberOfLines={1}>
                            {e.food.name}
                          </Text>
                          <Text style={font.tiny} numberOfLines={1}>
                            {num(e.grams)} g · <Text style={{ color: colors.protein }}>{num(e.macros.protein)} g prot</Text> ·{' '}
                            <Text style={{ color: colors.carbs }}>{num(e.macros.carbs)} g carb</Text> ·{' '}
                            <Text style={{ color: colors.fat }}>{num(e.macros.fat)} g gord</Text>
                          </Text>
                        </View>
                        <Text style={{ color: colors.text, fontWeight: '800' }}>
                          {num(e.macros.kcal)} <Text style={font.tiny}>kcal</Text>
                        </Text>
                        <Ionicons name="create-outline" size={16} color={colors.faint} />
                      </Pressable>
                    ))}
                  </View>
                )}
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

        {/* Dicas */}
        {recs.length > 0 && (
          <View style={{ gap: space.sm }}>
            <SectionTitle
              title="Dicas para hoje"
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
      </Screen>
      {toast ? <ToastBar toast={toast} onClose={closeToast} /> : <Fab label="Adicionar alimento" onPress={() => addFood(isToday ? mealForNow() : 'almoco')} />}
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, color, onPress }: { icon: IconName; label: string; color: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.94} style={s.quick} accessibilityLabel={label} accessibilityRole="button">
      <View style={[s.quickIcon, { backgroundColor: color + '24' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </PressableScale>
  );
}

function EqItem({ label, value, color = colors.text }: { label: string; value: number; color?: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <CountUp value={value} style={{ color, fontWeight: '800', fontSize: 17 }} />
      <Text style={{ color: '#A9A6C8', fontSize: 11 }}>{label}</Text>
    </View>
  );
}

function MacroProgress({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const pct = useTween(target > 0 ? Math.min(value / target, 1) : 0, 800, 0);
  const left = target - value;
  const status =
    left > 0.5 ? `faltam ${num(left)} g` : left >= -target * 0.1 ? 'meta batida ✓' : `passou ${num(-left)} g`;
  return (
    <View style={{ gap: 6 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={6} style={{ flexShrink: 1 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{label}</Text>
          <Text style={{ color: left < -target * 0.1 ? colors.fat : '#A9A6C8', fontSize: 12 }} numberOfLines={1}>
            · {status}
          </Text>
        </Row>
        <Text style={{ color: '#C9C6E8', fontSize: 13 }}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>{num(value)}</Text> / {num(target)} g
        </Text>
      </Row>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function MacroChips({ m }: { m: Macros }) {
  const items = [
    { v: m.protein, label: 'proteína', color: colors.protein },
    { v: m.carbs, label: 'carbo', color: colors.carbs },
    { v: m.fat, label: 'gordura', color: colors.fat },
  ];
  return (
    <Row gap={6}>
      {items.map((it) => (
        <View key={it.label} style={[s.chip, { backgroundColor: it.color + '18' }]}>
          <Text style={{ color: it.color, fontWeight: '800', fontSize: 13 }}>{num(it.v)} g</Text>
          <Text style={{ color: it.color, fontSize: 11, opacity: 0.85 }}>{it.label}</Text>
        </View>
      ))}
    </Row>
  );
}

function WaterCard({ water, target, onAdd, onRemove }: { water: number; target: number; onAdd: () => void; onRemove: () => void }) {
  const pct = useTween(Math.min(water / target, 1), 650, 0);
  const glasses = Math.round(water / 250);
  return (
    <Card style={{ flex: 1, paddingVertical: space.md, gap: 6 }}>
      <Row gap={8}>
        <Ionicons name="water" size={16} color={colors.water} />
        <Text style={[font.small, { color: colors.text, fontWeight: '700' }]}>Água</Text>
      </Row>
      <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>
        {(water / 1000).toFixed(2).replace('.', ',')} <Text style={font.small}>de {(target / 1000).toFixed(1).replace('.', ',')} L</Text>
      </Text>
      <View style={[s.track, { height: 6 }]}>
        <View style={[s.fill, { width: `${pct * 100}%`, backgroundColor: colors.water }]} />
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={font.tiny}>
          {glasses} {glasses === 1 ? 'copo' : 'copos'}
        </Text>
        <Row gap={6}>
          <IconButton icon="remove" size={14} filled={colors.cardAlt} onPress={onRemove} label="Remover 250 ml de água" />
          <IconButton icon="add" size={14} color="#04202B" filled={colors.water} onPress={onAdd} label="Adicionar 250 ml de água" />
        </Row>
      </Row>
    </Card>
  );
}

function ToastBar({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(v, { toValue: 1, useNativeDriver: Platform.OS !== 'web', speed: 16, bounciness: 6 }).start();
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [toast, v, onClose]);
  return (
    <Animated.View
      style={[
        s.toast,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
      ]}
    >
      <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
      <Text style={{ color: colors.text, flex: 1, fontWeight: '600' }} numberOfLines={2}>
        {toast.text}
      </Text>
      {toast.action && (
        <Pressable
          onPress={() => {
            onClose();
            toast.action?.onPress();
          }}
          hitSlop={8}
        >
          <Text style={{ color: colors.muted, fontWeight: '700' }}>{toast.action.label}</Text>
        </Pressable>
      )}
      {toast.undo && (
        <Pressable
          onPress={() => {
            toast.undo?.();
            onClose();
          }}
          hitSlop={8}
        >
          <Text style={{ color: colors.accent, fontWeight: '800' }}>Desfazer</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  dayDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  quickIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  equation: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  op: { color: '#A9A6C8', fontSize: 18, fontWeight: '700' },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  chip: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: radius.sm, gap: 1 },
  repeat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.accentDim,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 10,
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
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: '#23232F',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
