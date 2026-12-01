import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import { LayoutAnimation, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { BarChart, CountUp, MacroBar, ProgressRing, SplitBar } from '@/components/charts';
import { Card, FadeIn, IconBadge, IconButton, IconName, Row, Screen, Segmented, SectionTitle } from '@/components/ui';
import { computeWeek } from '@/lib/analysis';
import { addDays, shortDate, startOfWeek, todayKey } from '@/lib/dates';
import { TRAINING_LABELS } from '@/lib/labels';
import { macroSplit, round } from '@/lib/nutrition';
import { useStore } from '@/store/AppStore';
import { colors, font, gradients, space, toneColor } from '@/theme';

type View_ = 'kcal' | 'protein' | 'meals' | 'workouts';

function verdict(score: number, logged: number) {
  if (!logged) return { title: 'Semana em branco', text: 'Registre suas refeições para ver a análise.' };
  if (score >= 80) return { title: 'Semana excelente!', text: 'Consistência de quem chega no objetivo.' };
  if (score >= 60) return { title: 'Boa semana', text: 'Alguns ajustes e fica perfeita.' };
  if (score >= 40) return { title: 'Dá pra melhorar', text: 'Foque em registrar todo dia e bater a proteína.' };
  return { title: 'Semana difícil', text: 'Recomeçar faz parte. Um dia de cada vez.' };
}

export default function WeeklyScreen() {
  const { data, targets } = useStore();
  const [start, setStart] = useState(startOfWeek(todayKey()));
  const [view, setView] = useState<View_>('kcal');
  const [showAll, setShowAll] = useState(false);
  const { width } = useWindowDimensions();
  const chartW = Math.min(width, 640) - space.lg * 4;

  const week = useMemo(() => (targets ? computeWeek(data, start, targets) : null), [data, start, targets]);
  if (!week || !targets) return <Screen>{null}</Screen>;

  const isCurrent = start === startOfWeek(todayKey());
  const todayIdx = week.days.findIndex((d) => d.date === todayKey());
  const split = macroSplit(week.avg);
  const v = verdict(week.score, week.loggedDays);
  const planned = data.profile?.trainingDaysPerWeek ?? 0;
  const scoreColor = week.score >= 75 ? colors.accent : week.score >= 50 ? colors.warn : colors.fat;
  const insights = showAll ? week.insights : week.insights.slice(0, 3);

  const chart = {
    kcal: {
      title: `Média de ${round(week.avg.kcal)} kcal/dia`,
      sub: `meta ${targets.kcal} kcal · traço laranja = gasto estimado`,
      node: (
        <BarChart
          width={chartW}
          data={week.days.map((d) => ({ label: d.label, value: round(d.totals.kcal) }))}
          target={targets.kcal}
          secondary={week.days.map((d) => (d.logged ? d.expenditure : 0))}
          highlightIndex={todayIdx >= 0 ? todayIdx : undefined}
        />
      ),
    },
    protein: {
      title: `Média de ${round(week.avg.protein)} g de proteína`,
      sub: `meta ${targets.protein} g · bateu em ${week.proteinHitDays} dia(s)`,
      node: (
        <BarChart
          width={chartW}
          color={colors.protein}
          unit="g"
          data={week.days.map((d) => ({ label: d.label, value: round(d.totals.protein) }))}
          target={targets.protein}
          highlightIndex={todayIdx >= 0 ? todayIdx : undefined}
        />
      ),
    },
    meals: {
      title: `${week.totalMeals} refeições na semana`,
      sub: `${week.loggedDays ? (week.totalMeals / week.loggedDays).toFixed(1).replace('.', ',') : 0} por dia · planejado ${data.profile?.mealsPerDay ?? 0}`,
      node: (
        <BarChart
          width={chartW}
          color={colors.violet}
          data={week.days.map((d) => ({ label: d.label, value: d.meals }))}
          target={data.profile?.mealsPerDay}
          highlightIndex={todayIdx >= 0 ? todayIdx : undefined}
        />
      ),
    },
    workouts: {
      title: `${week.workouts.length} treino(s) · ${week.workoutMinutes} min`,
      sub: `${week.workoutKcal} kcal gastas · meta ${planned} treinos`,
      node: (
        <BarChart
          width={chartW}
          color={colors.burn}
          data={week.days.map((d) => ({ label: d.label, value: d.workoutKcal }))}
          highlightIndex={todayIdx >= 0 ? todayIdx : undefined}
        />
      ),
    },
  }[view];

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={font.small}>Sua semana</Text>
          <Text style={font.h1}>
            {shortDate(start)} – {shortDate(addDays(start, 6))}
          </Text>
        </View>
        <IconButton icon="chevron-back" size={18} filled={colors.card} onPress={() => setStart(addDays(start, -7))} label="Semana anterior" />
        <IconButton
          icon="chevron-forward"
          size={18}
          filled={colors.card}
          color={isCurrent ? colors.faint : colors.text}
          onPress={() => !isCurrent && setStart(addDays(start, 7))}
          label="Próxima semana"
        />
      </Row>

      <FadeIn key={start}>
        <Card gradient={gradients.hero} style={{ gap: space.lg }}>
          <Row gap={space.lg}>
            <ProgressRing value={week.score} max={100} size={112} stroke={11} color={scoreColor}>
              <CountUp value={week.score} style={{ color: colors.text, fontSize: 32, fontWeight: '800' }} />
              <Text style={{ color: '#A9A6C8', fontSize: 11, marginTop: -2 }}>de 100</Text>
            </ProgressRing>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={font.h2}>{v.title}</Text>
              <Text style={[font.small, { color: '#C9C6E8' }]}>{v.text}</Text>
            </View>
          </Row>
          <Row style={{ justifyContent: 'space-between' }} gap={8}>
            <Pill icon="calendar" color={colors.accent} value={`${week.loggedDays}/7`} label="dias" />
            <Pill icon="flame" color={colors.kcal} value={`${week.kcalAdherenceDays}`} label="na meta" />
            <Pill icon="egg" color={colors.protein} value={`${week.proteinHitDays}`} label="proteína" />
            <Pill icon="barbell" color={colors.burn} value={`${week.workouts.length}/${planned}`} label="treinos" />
          </Row>
        </Card>
      </FadeIn>

      <Segmented<View_>
        value={view}
        onChange={setView}
        options={[
          { value: 'kcal', label: 'Calorias' },
          { value: 'protein', label: 'Proteína' },
          { value: 'meals', label: 'Refeições' },
          { value: 'workouts', label: 'Treinos' },
        ]}
      />
      <Card>
        <View style={{ gap: 2 }}>
          <Text style={font.h3}>{chart.title}</Text>
          <Text style={font.tiny}>{chart.sub}</Text>
        </View>
        {chart.node}
        {view === 'workouts' &&
          week.workouts.map((w) => (
            <Text key={w.id} style={font.small}>
              {shortDate(w.date)} · {TRAINING_LABELS[w.type]} · {w.durationMin} min · {w.kcal} kcal
            </Text>
          ))}
        {view === 'meals' && week.topFoods.length > 0 && (
          <View style={{ gap: 6 }}>
            <Text style={font.label}>Mais consumidos</Text>
            {week.topFoods.slice(0, 3).map((f, i) => (
              <Row key={f.name} style={{ justifyContent: 'space-between' }}>
                <Text style={[font.small, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                  {i + 1}. {f.name}
                </Text>
                <Text style={font.small}>{f.count}x</Text>
              </Row>
            ))}
          </View>
        )}
        {view === 'protein' && (
          <View style={{ gap: 10 }}>
            <MacroBar label="Carboidratos (média)" value={week.avg.carbs} target={targets.carbs} color={colors.carbs} />
            <MacroBar label="Gorduras (média)" value={week.avg.fat} target={targets.fat} color={colors.fat} />
            <MacroBar label="Fibras (média)" value={week.avg.fiber} target={targets.fiber} color={colors.fiber} />
            <SplitBar
              parts={[
                { value: split.protein, color: colors.protein },
                { value: split.carbs, color: colors.carbs },
                { value: split.fat, color: colors.fat },
              ]}
            />
            <Text style={font.tiny}>
              Calorias vindas de: proteína {Math.round(split.protein * 100)}% · carbo {Math.round(split.carbs * 100)}% · gordura{' '}
              {Math.round(split.fat * 100)}%
            </Text>
          </View>
        )}
      </Card>

      <Card>
        <Row>
          <IconBadge icon="swap-vertical" color={week.netBalance > 0 ? colors.warn : colors.info} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={font.tiny}>Balanço da semana</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>
              {week.netBalance > 0 ? '+' : ''}
              {week.netBalance.toLocaleString('pt-BR')} <Text style={font.small}>kcal</Text>
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: week.estWeightChangeKg > 0 ? colors.warn : colors.info }}>
              {week.estWeightChangeKg > 0 ? '+' : ''}
              {week.estWeightChangeKg.toFixed(2).replace('.', ',')} kg
            </Text>
            <Text style={font.tiny}>estimado</Text>
          </View>
        </Row>
        <Text style={font.tiny}>
          Comeu {week.totalIntake.toLocaleString('pt-BR')} kcal · gastou ~{week.totalExpenditure.toLocaleString('pt-BR')} kcal (metabolismo + treinos)
          {week.weightStart !== undefined && week.weightEnd !== undefined
            ? ` · balança: ${week.weightStart} → ${week.weightEnd} kg`
            : ''}
        </Text>
      </Card>

      <SectionTitle title="Destaques" />
      <View style={{ gap: space.sm }}>
        {insights.map((ins, i) => (
          <FadeIn key={`${start}-${i}`} delay={i * 60}>
            <Card style={{ paddingVertical: space.md }}>
              <Row style={{ alignItems: 'flex-start' }}>
                <IconBadge icon={ins.icon as IconName} color={toneColor[ins.tone]} size={34} />
                <Text style={[font.small, { color: colors.text, flex: 1, lineHeight: 19, paddingTop: 7 }]}>{ins.text}</Text>
              </Row>
            </Card>
          </FadeIn>
        ))}
        {week.insights.length > 3 && (
          <Pressable
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setShowAll(!showAll);
            }}
            style={{ alignItems: 'center', padding: 8 }}
          >
            <Row gap={4}>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>{showAll ? 'Mostrar menos' : `Ver mais ${week.insights.length - 3}`}</Text>
              <Ionicons name={showAll ? 'chevron-up' : 'chevron-down'} size={14} color={colors.accent} />
            </Row>
          </Pressable>
        )}
      </View>
    </Screen>
  );
}

function Pill({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', gap: 2 }}>
      <Row gap={4}>
        <Ionicons name={icon} size={12} color={color} />
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{value}</Text>
      </Row>
      <Text style={{ color: '#A9A6C8', fontSize: 10 }}>{label}</Text>
    </View>
  );
}
