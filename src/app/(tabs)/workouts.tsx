import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Empty, Field, IconButton, IconName, Row, Screen, SectionTitle, Stat } from '@/components/ui';
import { confirmAction, notify } from '@/lib/confirm';
import { addDays, friendlyDay, startOfWeek, todayKey } from '@/lib/dates';
import { INTENSITY_LABELS, TRAINING_ICONS, TRAINING_LABELS } from '@/lib/labels';
import { baseExpenditure, round } from '@/lib/nutrition';
import { useStore } from '@/store/AppStore';
import { colors, font, space } from '@/theme';

export default function WorkoutsScreen() {
  const { data, removeWorkout, logWeight } = useStore();
  const [weight, setWeight] = useState('');
  const profile = data.profile;

  const weekStart = startOfWeek(todayKey());
  const weekWorkouts = data.workouts.filter((w) => w.date >= weekStart);
  const weekKcal = weekWorkouts.reduce((a, w) => a + w.kcal, 0);
  const weekMin = weekWorkouts.reduce((a, w) => a + w.durationMin, 0);

  const grouped = useMemo(() => {
    const since = addDays(todayKey(), -60);
    const list = data.workouts
      .filter((w) => w.date >= since)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    const map = new Map<string, typeof list>();
    list.forEach((w) => map.set(w.date, [...(map.get(w.date) ?? []), w]));
    return Array.from(map.entries());
  }, [data.workouts]);

  const lastWeights = [...data.weights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  const saveWeight = () => {
    const kg = parseFloat(weight.replace(',', '.'));
    if (!Number.isFinite(kg) || kg < 25 || kg > 350) {
      notify('Peso inválido', 'Informe um peso entre 25 e 350 kg.');
      return;
    }
    logWeight(round(kg, 1));
    setWeight('');
  };

  const base = profile ? round(baseExpenditure(profile)) : 0;
  const todayBurn = data.workouts.filter((w) => w.date === todayKey()).reduce((a, w) => a + w.kcal, 0);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={font.h1}>Treinos</Text>
        <Button small title="Registrar" icon="add" onPress={() => router.push('/add-workout')} />
      </Row>

      <Card>
        <SectionTitle title="Gasto calórico de hoje" />
        <Row>
          <Stat label="Metabolismo + rotina" value={base} unit="kcal" icon="body" />
          <Stat label="Treinos" value={todayBurn} unit="kcal" icon="flame" color={colors.burn} />
          <Stat label="Total" value={base + todayBurn} unit="kcal" icon="calculator" color={colors.accent} />
        </Row>
      </Card>

      <Card>
        <SectionTitle
          title="Esta semana"
          right={
            <Text style={font.tiny}>
              meta: {profile?.trainingDaysPerWeek ?? 0} treinos
            </Text>
          }
        />
        <Row>
          <Stat label="Sessões" value={weekWorkouts.length} icon="barbell" color={colors.burn} />
          <Stat label="Minutos" value={weekMin} icon="time" />
          <Stat label="Gasto" value={weekKcal} unit="kcal" icon="flame" color={colors.burn} />
        </Row>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: Math.max(profile?.trainingDaysPerWeek ?? 0, weekWorkouts.length) }).map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 4,
                backgroundColor: i < weekWorkouts.length ? colors.burn : colors.cardAlt,
              }}
            />
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle title="Peso corporal" right={profile && <Text style={font.small}>atual: {profile.weightKg} kg</Text>} />
        <Row style={{ alignItems: 'flex-end' }}>
          <Field label="Registrar peso de hoje" placeholder="Ex.: 78,5" keyboardType="decimal-pad" suffix="kg" value={weight} onChangeText={setWeight} />
          <Button title="Salvar" onPress={saveWeight} disabled={!weight} />
        </Row>
        {lastWeights.map((w, i) => {
          const prev = lastWeights[i + 1];
          const diff = prev ? w.kg - prev.kg : 0;
          return (
            <Row key={w.date} style={{ justifyContent: 'space-between' }}>
              <Text style={[font.small, { textTransform: 'capitalize' }]}>{friendlyDay(w.date)}</Text>
              <Text style={[font.small, { color: colors.text }]}>
                {w.kg} kg{' '}
                {prev ? (
                  <Text style={{ color: diff > 0 ? colors.warn : diff < 0 ? colors.info : colors.muted }}>
                    ({diff > 0 ? '+' : ''}
                    {diff.toFixed(1)})
                  </Text>
                ) : null}
              </Text>
            </Row>
          );
        })}
      </Card>

      <SectionTitle title="Histórico (60 dias)" />
      {grouped.length === 0 && (
        <Card>
          <Empty icon="barbell-outline" title="Nenhum treino ainda" text="Registre seus treinos para calcular o gasto calórico." />
        </Card>
      )}
      {grouped.map(([date, list]) => (
        <View key={date} style={{ gap: space.sm }}>
          <Text style={[font.small, { textTransform: 'capitalize' }]}>{friendlyDay(date)}</Text>
          {list.map((w) => (
            <Card key={w.id} style={{ paddingVertical: space.md }}>
              <Row>
                <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.burn + '22', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={TRAINING_ICONS[w.type] as IconName} size={20} color={colors.burn} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={font.h3}>{TRAINING_LABELS[w.type]}</Text>
                  <Text style={font.tiny}>
                    {w.durationMin} min · {INTENSITY_LABELS[w.intensity]}
                    {w.notes ? ` · ${w.notes}` : ''}
                  </Text>
                </View>
                <Text style={[font.h3, { color: colors.burn }]}>{w.kcal} kcal</Text>
                <IconButton
                  icon="trash-outline"
                  color={colors.faint}
                  size={18}
                  onPress={() => confirmAction('Apagar treino?', TRAINING_LABELS[w.type], () => removeWorkout(w.id))}
                />
              </Row>
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}
