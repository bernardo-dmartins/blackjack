import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { BarChart, MacroBar, SplitBar } from '@/components/charts';
import { Card, Divider, IconButton, IconName, Row, Screen, SectionTitle, Stat } from '@/components/ui';
import { computeWeek } from '@/lib/analysis';
import { addDays, shortDate, startOfWeek, todayKey } from '@/lib/dates';
import { TRAINING_LABELS } from '@/lib/labels';
import { macroSplit, round } from '@/lib/nutrition';
import { useStore } from '@/store/AppStore';
import { colors, font, space, toneColor } from '@/theme';

export default function WeeklyScreen() {
  const { data, targets } = useStore();
  const [start, setStart] = useState(startOfWeek(todayKey()));
  const { width } = useWindowDimensions();
  const chartW = Math.min(width, 600) - space.lg * 4;

  const week = useMemo(() => (targets ? computeWeek(data, start, targets) : null), [data, start, targets]);
  if (!week || !targets) return <Screen>{null}</Screen>;

  const isCurrent = start === startOfWeek(todayKey());
  const todayIdx = week.days.findIndex((d) => d.date === todayKey());
  const split = macroSplit(week.avg);
  const scoreColor = week.score >= 75 ? colors.accent : week.score >= 50 ? colors.warn : colors.danger;

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Text style={font.small}>Análise semanal</Text>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton icon="chevron-back" onPress={() => setStart(addDays(start, -7))} label="Semana anterior" />
          <Text style={font.h2}>
            {shortDate(start)} – {shortDate(addDays(start, 6))}
          </Text>
          <IconButton
            icon="chevron-forward"
            onPress={() => setStart(addDays(start, 7))}
            color={isCurrent ? colors.faint : colors.text}
            label="Próxima semana"
          />
        </Row>
      </View>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ gap: 2 }}>
            <Text style={font.small}>Pontuação da semana</Text>
            <Text style={[font.h1, { color: scoreColor, fontSize: 40 }]}>
              {week.score}
              <Text style={[font.small, { fontSize: 16 }]}>/100</Text>
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Text style={font.small}>{week.loggedDays}/7 dias registrados</Text>
            <Text style={font.small}>{week.kcalAdherenceDays} dias na meta de kcal</Text>
            <Text style={font.small}>{week.proteinHitDays} dias na meta de proteína</Text>
          </View>
        </Row>
      </Card>

      <Card>
        <SectionTitle title="Calorias por dia" right={<Text style={font.tiny}>meta {targets.kcal} kcal</Text>} />
        <BarChart
          width={chartW}
          data={week.days.map((d) => ({ label: d.label, value: round(d.totals.kcal) }))}
          target={targets.kcal}
          secondary={week.days.map((d) => (d.logged ? d.expenditure : 0))}
          highlightIndex={todayIdx >= 0 ? todayIdx : undefined}
        />
        <Row gap={16}>
          <Legend color={colors.kcal} label="Consumo" />
          <Legend color={colors.burn} label="Gasto estimado" />
          <Legend color={colors.muted} label="Meta" dashed />
        </Row>
      </Card>

      <Card>
        <SectionTitle title="Balanço energético" />
        <Row>
          <Stat label="Consumido" value={week.totalIntake.toLocaleString('pt-BR')} unit="kcal" color={colors.kcal} icon="restaurant" />
          <Stat label="Gasto total" value={week.totalExpenditure.toLocaleString('pt-BR')} unit="kcal" color={colors.burn} icon="flame" />
        </Row>
        <Row>
          <Stat
            label="Saldo"
            value={`${week.netBalance > 0 ? '+' : ''}${week.netBalance.toLocaleString('pt-BR')}`}
            unit="kcal"
            color={week.netBalance > 0 ? colors.warn : colors.info}
            icon="swap-vertical"
          />
          <Stat
            label="Variação estimada"
            value={`${week.estWeightChangeKg > 0 ? '+' : ''}${week.estWeightChangeKg.toFixed(2)}`}
            unit="kg"
            icon="scale"
          />
        </Row>
        {week.weightStart !== undefined && week.weightEnd !== undefined && (
          <Text style={font.small}>
            Peso registrado: {week.weightStart} kg → {week.weightEnd} kg (
            {week.weightEnd - week.weightStart > 0 ? '+' : ''}
            {(week.weightEnd - week.weightStart).toFixed(1)} kg)
          </Text>
        )}
        <Text style={font.tiny}>
          Gasto = TMB × atividade diária + treinos registrados (apenas dias com refeições registradas).
        </Text>
      </Card>

      <Card>
        <SectionTitle title="Médias diárias" right={<Text style={font.tiny}>{round(week.avg.kcal)} kcal/dia</Text>} />
        <MacroBar label="Proteína" value={week.avg.protein} target={targets.protein} color={colors.protein} />
        <MacroBar label="Carboidratos" value={week.avg.carbs} target={targets.carbs} color={colors.carbs} />
        <MacroBar label="Gorduras" value={week.avg.fat} target={targets.fat} color={colors.fat} />
        <MacroBar label="Fibras" value={week.avg.fiber} target={targets.fiber} color={colors.fiber} />
        <MacroBar label="Água" value={week.avgWater} target={targets.waterMl} color={colors.water} unit="ml" />
        <View style={{ gap: 6, marginTop: 4 }}>
          <Text style={font.tiny}>Distribuição das calorias</Text>
          <SplitBar
            parts={[
              { value: split.protein, color: colors.protein },
              { value: split.carbs, color: colors.carbs },
              { value: split.fat, color: colors.fat },
            ]}
          />
          <Text style={font.tiny}>
            Proteína {Math.round(split.protein * 100)}% · Carbo {Math.round(split.carbs * 100)}% · Gordura{' '}
            {Math.round(split.fat * 100)}%
          </Text>
        </View>
      </Card>

      <Card>
        <SectionTitle title="Refeições" right={<Text style={font.tiny}>{week.totalEntries} itens</Text>} />
        <Row>
          <Stat label="Refeições feitas" value={week.totalMeals} icon="restaurant" color={colors.accent} />
          <Stat
            label="Média por dia"
            value={week.loggedDays ? (week.totalMeals / week.loggedDays).toFixed(1) : '0'}
            icon="time"
          />
        </Row>
        <BarChart
          width={chartW}
          height={110}
          color={colors.info}
          data={week.days.map((d) => ({ label: d.label, value: d.meals }))}
          target={data.profile?.mealsPerDay}
        />
        {week.mealFrequency.length > 0 && (
          <View style={{ gap: 4 }}>
            {week.mealFrequency.map((m) => (
              <Row key={m.meal} style={{ justifyContent: 'space-between' }}>
                <Text style={font.small}>{m.label}</Text>
                <Text style={[font.small, { color: colors.text }]}>{m.count}x</Text>
              </Row>
            ))}
          </View>
        )}
        {week.topFoods.length > 0 && (
          <>
            <Divider />
            <Text style={font.h3}>Mais consumidos</Text>
            {week.topFoods.map((f, i) => (
              <Row key={f.name} style={{ justifyContent: 'space-between' }}>
                <Text style={[font.small, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                  {i + 1}. {f.name}
                </Text>
                <Text style={font.small}>
                  {f.count}x · {round(f.kcal)} kcal
                </Text>
              </Row>
            ))}
          </>
        )}
      </Card>

      <Card>
        <SectionTitle
          title="Treinos"
          right={
            <Text style={font.tiny}>
              {week.workouts.length}/{data.profile?.trainingDaysPerWeek ?? 0} planejados
            </Text>
          }
        />
        <Row>
          <Stat label="Sessões" value={week.workouts.length} icon="barbell" color={colors.burn} />
          <Stat label="Minutos" value={week.workoutMinutes} icon="time" />
          <Stat label="Gasto" value={week.workoutKcal} unit="kcal" icon="flame" color={colors.burn} />
        </Row>
        {week.workouts.map((w) => (
          <Text key={w.id} style={font.small}>
            {shortDate(w.date)} · {TRAINING_LABELS[w.type]} · {w.durationMin} min · {w.kcal} kcal
          </Text>
        ))}
      </Card>

      <Card>
        <SectionTitle title="Insights" />
        {week.insights.map((ins, i) => (
          <Row key={i} gap={10} style={{ alignItems: 'flex-start' }}>
            <Ionicons name={ins.icon as IconName} size={18} color={toneColor[ins.tone]} style={{ marginTop: 1 }} />
            <Text style={[font.small, { color: colors.text, flex: 1 }]}>{ins.text}</Text>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}

function Legend({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <Row gap={6}>
      <View
        style={{
          width: 12,
          height: dashed ? 0 : 4,
          borderRadius: 2,
          backgroundColor: dashed ? 'transparent' : color,
          borderTopWidth: dashed ? 1 : 0,
          borderStyle: 'dashed',
          borderColor: color,
        }}
      />
      <Text style={font.tiny}>{label}</Text>
    </Row>
  );
}
