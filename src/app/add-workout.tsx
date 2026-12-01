import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Text } from 'react-native';
import { Button, Card, Chip, ChipGroup, Field, Label, Row, Screen, Stepper } from '@/components/ui';
import { addDays, friendlyDay, todayKey } from '@/lib/dates';
import { INTENSITY_LABELS, TRAINING_LABELS } from '@/lib/labels';
import { workoutKcal } from '@/lib/nutrition';
import type { Intensity, TrainingType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font } from '@/theme';

export default function AddWorkout() {
  const { data, addWorkout } = useStore();
  const p = data.profile;
  const [type, setType] = useState<TrainingType>(p?.trainingTypes[0] ?? 'musculacao');
  const [duration, setDuration] = useState(p?.trainingMinutes ?? 60);
  const [intensity, setIntensity] = useState<Intensity>(p?.trainingIntensity ?? 'moderada');
  const [date, setDate] = useState(todayKey());
  const [notes, setNotes] = useState('');
  const [manualKcal, setManualKcal] = useState('');

  const estimated = useMemo(
    () => workoutKcal(type, duration, intensity, p?.weightKg ?? 70),
    [type, duration, intensity, p?.weightKg],
  );
  const kcal = parseInt(manualKcal, 10) > 0 ? parseInt(manualKcal, 10) : estimated;

  // tipos do perfil primeiro
  const ordered = [
    ...(p?.trainingTypes ?? []),
    ...(Object.keys(TRAINING_LABELS) as TrainingType[]).filter((t) => !p?.trainingTypes.includes(t)),
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={[]}>
        <Card>
          <Label>Modalidade</Label>
          <ChipGroup<TrainingType> options={ordered.map((t) => ({ value: t, label: TRAINING_LABELS[t] }))} value={type} onChange={setType} />
        </Card>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Duração</Label>
            <Stepper value={duration} step={5} min={5} max={300} format={(v) => `${v} min`} onChange={setDuration} />
          </Row>
          <Label>Intensidade</Label>
          <ChipGroup<Intensity>
            options={(Object.keys(INTENSITY_LABELS) as Intensity[]).map((v) => ({ value: v, label: INTENSITY_LABELS[v] }))}
            value={intensity}
            onChange={setIntensity}
          />
          <Label>Dia</Label>
          <Row gap={8}>
            {[0, -1, -2].map((d) => {
              const k = addDays(todayKey(), d);
              return <Chip key={k} label={friendlyDay(k)} selected={date === k} onPress={() => setDate(k)} />;
            })}
          </Row>
        </Card>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={font.h3}>Gasto estimado</Text>
            <Text style={[font.h1, { color: colors.burn }]}>{kcal} kcal</Text>
          </Row>
          <Text style={font.tiny}>
            Cálculo por MET × peso ({p?.weightKg ?? 70} kg) × tempo. Se seu relógio/app mostrar o valor, informe abaixo.
          </Text>
          <Field label="Calorias do relógio (opcional)" keyboardType="number-pad" suffix="kcal" value={manualKcal} onChangeText={setManualKcal} />
          <Field label="Observações" placeholder="Ex.: treino A — peito e tríceps" value={notes} onChangeText={setNotes} />
        </Card>
        <Button
          title="Salvar treino"
          icon="checkmark"
          onPress={() => {
            addWorkout({ date, type, durationMin: duration, intensity, kcal, notes: notes.trim() || undefined });
            router.back();
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
