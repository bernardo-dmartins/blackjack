import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { CountUp } from '@/components/charts';
import { Button, Card, Empty, FadeIn, Field, IconButton, IconName, Row, Screen, SectionTitle } from '@/components/ui';
import { confirmAction, notify } from '@/lib/confirm';
import { addDays, friendlyDay, startOfWeek, todayKey } from '@/lib/dates';
import { INTENSITY_LABELS, TRAINING_ICONS, TRAINING_LABELS } from '@/lib/labels';
import { baseExpenditure, round } from '@/lib/nutrition';
import { useStore } from '@/store/AppStore';
import { colors, font, gradients, space } from '@/theme';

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
  const planned = profile?.trainingDaysPerWeek ?? 0;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={font.h1}>Treinos</Text>
        <Button small title="Registrar" icon="add" onPress={() => router.push('/add-workout')} />
      </Row>

      <FadeIn>
        <Card gradient={gradients.hero} style={{ gap: space.lg }}>
          <View>
            <Text style={[font.small, { color: '#C9C6E8' }]}>Gasto estimado hoje</Text>
            <Row gap={6} style={{ alignItems: 'baseline' }}>
              <CountUp value={base + todayBurn} style={[font.display, { color: colors.text }]} />
              <Text style={[font.h3, { color: '#C9C6E8' }]}>kcal</Text>
            </Row>
            <Text style={[font.tiny, { color: '#A9A6C8' }]}>
              {base.toLocaleString('pt-BR')} metabolismo e rotina · <Text style={{ color: colors.burn, fontWeight: '700' }}>{todayBurn} em treinos</Text>
            </Text>
          </View>
          <View style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[font.small, { color: colors.text, fontWeight: '700' }]}>
                Semana: {weekWorkouts.length} de {planned} treinos
              </Text>
              <Text style={[font.tiny, { color: '#A9A6C8' }]}>
                {weekMin} min · {weekKcal} kcal
              </Text>
            </Row>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {Array.from({ length: Math.max(planned, weekWorkouts.length, 1) }).map((_, i) => (
                <View
                  key={i}
                  style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i < weekWorkouts.length ? colors.burn : 'rgba(255,255,255,0.1)' }}
                />
              ))}
            </View>
          </View>
        </Card>
      </FadeIn>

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
