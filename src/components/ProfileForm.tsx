import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  ACTIVITY_LABELS,
  GOAL_LABELS,
  INTENSITY_LABELS,
  RESTRICTION_LABELS,
  SEX_LABELS,
  TRAINING_LABELS,
} from '@/lib/labels';
import { notify } from '@/lib/confirm';
import { calculateTargets, tdee, round } from '@/lib/nutrition';
import type {
  ActivityLevel,
  DietRestriction,
  Goal,
  Intensity,
  Profile,
  Sex,
  TrainingType,
} from '@/lib/types';
import { colors, font, radius, space } from '@/theme';
import { Button, Card, ChipGroup, Field, Label, Row, Stepper } from './ui';

type Draft = Omit<Profile, 'updatedAt'>;

const DEFAULT: Draft = {
  name: '',
  sex: 'masculino',
  age: 28,
  heightCm: 175,
  weightKg: 75,
  activityLevel: 'leve',
  goal: 'perder',
  trainingTypes: ['musculacao'],
  trainingDaysPerWeek: 4,
  trainingMinutes: 60,
  trainingIntensity: 'moderada',
  mealsPerDay: 4,
  restrictions: [],
  wakeTime: '07:00',
  sleepTime: '23:00',
};

const toStr = (n?: number) => (n === undefined || n === null || Number.isNaN(n) ? '' : String(n).replace('.', ','));
const toNum = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

export function ProfileForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Profile | null;
  submitLabel: string;
  onSubmit: (p: Draft) => void;
}) {
  const [d, setD] = useState<Draft>(() => ({ ...DEFAULT, ...(initial ?? {}) }));
  const [num, setNum] = useState({
    age: toStr(initial?.age ?? DEFAULT.age),
    heightCm: toStr(initial?.heightCm ?? DEFAULT.heightCm),
    weightKg: toStr(initial?.weightKg ?? DEFAULT.weightKg),
    targetWeightKg: toStr(initial?.targetWeightKg),
    bodyFatPct: toStr(initial?.bodyFatPct),
    kcal: toStr(initial?.customTargets?.kcal),
    protein: toStr(initial?.customTargets?.protein),
    carbs: toStr(initial?.customTargets?.carbs),
    fat: toStr(initial?.customTargets?.fat),
  });
  const [showCustom, setShowCustom] = useState(!!initial?.customTargets && Object.keys(initial.customTargets).length > 0);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const draft: Draft = useMemo(
    () => ({
      ...d,
      age: toNum(num.age) ?? 0,
      heightCm: toNum(num.heightCm) ?? 0,
      weightKg: toNum(num.weightKg) ?? 0,
      targetWeightKg: toNum(num.targetWeightKg),
      bodyFatPct: toNum(num.bodyFatPct),
      customTargets: showCustom
        ? {
            kcal: toNum(num.kcal),
            protein: toNum(num.protein),
            carbs: toNum(num.carbs),
            fat: toNum(num.fat),
          }
        : undefined,
    }),
    [d, num, showCustom],
  );

  const valid = draft.age >= 12 && draft.age <= 100 && draft.heightCm >= 120 && draft.heightCm <= 230 && draft.weightKg >= 30 && draft.weightKg <= 300;

  const preview = useMemo(() => {
    if (!valid) return null;
    const p = { ...draft, updatedAt: '' };
    return { t: calculateTargets(p), tdee: round(tdee(p)) };
  }, [draft, valid]);

  const submit = () => {
    if (!valid) {
      notify('Confira seus dados', 'Idade (12–100), altura (120–230 cm) e peso (30–300 kg) são obrigatórios.');
      return;
    }
    onSubmit({ ...draft, name: draft.name.trim() });
  };

  return (
    <View style={{ gap: space.lg }}>
      <Card>
        <Text style={font.h3}>Sobre você</Text>
        <Field label="Nome" placeholder="Como quer ser chamado(a)?" value={d.name} onChangeText={(v) => set('name', v)} />
        <Label>Sexo biológico (usado no cálculo do metabolismo)</Label>
        <ChipGroup<Sex>
          options={(Object.keys(SEX_LABELS) as Sex[]).map((v) => ({ value: v, label: SEX_LABELS[v] }))}
          value={d.sex}
          onChange={(v) => set('sex', v)}
        />
        <Row>
          <Field label="Idade" keyboardType="number-pad" suffix="anos" value={num.age} onChangeText={(v) => setNum({ ...num, age: v })} />
          <Field label="Altura" keyboardType="number-pad" suffix="cm" value={num.heightCm} onChangeText={(v) => setNum({ ...num, heightCm: v })} />
        </Row>
        <Row>
          <Field label="Peso atual" keyboardType="decimal-pad" suffix="kg" value={num.weightKg} onChangeText={(v) => setNum({ ...num, weightKg: v })} />
          <Field label="Peso desejado" placeholder="opcional" keyboardType="decimal-pad" suffix="kg" value={num.targetWeightKg} onChangeText={(v) => setNum({ ...num, targetWeightKg: v })} />
        </Row>
        <Field
          label="% de gordura corporal"
          placeholder="opcional (bioimpedância, dobras…)"
          keyboardType="decimal-pad"
          suffix="%"
          value={num.bodyFatPct}
          onChangeText={(v) => setNum({ ...num, bodyFatPct: v })}
          hint="Se informado, o cálculo usa sua massa magra (mais preciso)."
        />
      </Card>

      <Card>
        <Text style={font.h3}>Objetivo</Text>
        <OptionList<Goal>
          value={d.goal}
          onChange={(v) => set('goal', v)}
          options={(Object.keys(GOAL_LABELS) as Goal[]).map((v) => ({ value: v, ...GOAL_LABELS[v] }))}
        />
      </Card>

      <Card>
        <Text style={font.h3}>Rotina (fora dos treinos)</Text>
        <OptionList<ActivityLevel>
          value={d.activityLevel}
          onChange={(v) => set('activityLevel', v)}
          options={(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((v) => ({ value: v, ...ACTIVITY_LABELS[v] }))}
        />
      </Card>

      <Card>
        <Text style={font.h3}>Treinos</Text>
        <Label>O que você pratica?</Label>
        <ChipGroup<TrainingType>
          multi
          options={(Object.keys(TRAINING_LABELS) as TrainingType[]).map((v) => ({ value: v, label: TRAINING_LABELS[v] }))}
          value={d.trainingTypes}
          onChange={(v) => set('trainingTypes', toggle(d.trainingTypes, v))}
        />
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Dias por semana</Label>
          <Stepper value={d.trainingDaysPerWeek} min={0} max={7} onChange={(v) => set('trainingDaysPerWeek', v)} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Duração média</Label>
          <Stepper value={d.trainingMinutes} min={15} max={240} step={15} format={(v) => `${v} min`} onChange={(v) => set('trainingMinutes', v)} />
        </Row>
        <Label>Intensidade</Label>
        <ChipGroup<Intensity>
          options={(Object.keys(INTENSITY_LABELS) as Intensity[]).map((v) => ({ value: v, label: INTENSITY_LABELS[v] }))}
          value={d.trainingIntensity}
          onChange={(v) => set('trainingIntensity', v)}
        />
      </Card>

      <Card>
        <Text style={font.h3}>Alimentação</Text>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Refeições por dia</Label>
          <Stepper value={d.mealsPerDay} min={2} max={6} onChange={(v) => set('mealsPerDay', v)} />
        </Row>
        <Label>Restrições alimentares</Label>
        <ChipGroup<DietRestriction>
          multi
          options={(Object.keys(RESTRICTION_LABELS) as DietRestriction[]).map((v) => ({ value: v, label: RESTRICTION_LABELS[v] }))}
          value={d.restrictions}
          onChange={(v) => set('restrictions', toggle(d.restrictions, v))}
        />
        <Row>
          <Field label="Acordo às" placeholder="07:00" value={d.wakeTime} onChangeText={(v) => set('wakeTime', v)} maxLength={5} />
          <Field label="Durmo às" placeholder="23:00" value={d.sleepTime} onChangeText={(v) => set('sleepTime', v)} maxLength={5} />
        </Row>
        <Field
          label="Observações"
          placeholder="Ex.: treino em jejum, não gosto de peixe…"
          value={d.notes ?? ''}
          onChangeText={(v) => set('notes', v)}
          multiline
        />
      </Card>

      <Card>
        <Pressable onPress={() => setShowCustom(!showCustom)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={font.h3}>Metas personalizadas</Text>
            <Text style={{ color: colors.accent, fontWeight: '700' }}>{showCustom ? 'Usar calculadas' : 'Definir manualmente'}</Text>
          </Row>
        </Pressable>
        <Text style={font.small}>
          Se você segue um plano de nutricionista, defina as metas manualmente. Campos vazios usam o valor calculado.
        </Text>
        {showCustom && (
          <>
            <Row>
              <Field label="Calorias" keyboardType="number-pad" suffix="kcal" value={num.kcal} onChangeText={(v) => setNum({ ...num, kcal: v })} />
              <Field label="Proteína" keyboardType="number-pad" suffix="g" value={num.protein} onChangeText={(v) => setNum({ ...num, protein: v })} />
            </Row>
            <Row>
              <Field label="Carboidratos" keyboardType="number-pad" suffix="g" value={num.carbs} onChangeText={(v) => setNum({ ...num, carbs: v })} />
              <Field label="Gorduras" keyboardType="number-pad" suffix="g" value={num.fat} onChangeText={(v) => setNum({ ...num, fat: v })} />
            </Row>
          </>
        )}
      </Card>

      {preview && (
        <Card style={{ borderColor: colors.accent + '66' }}>
          <Text style={font.h3}>Suas metas diárias</Text>
          <Text style={font.small}>Gasto total estimado: {preview.tdee} kcal/dia</Text>
          <Row style={{ justifyContent: 'space-between' }}>
            <Metric label="Calorias" value={`${preview.t.kcal}`} color={colors.kcal} />
            <Metric label="Proteína" value={`${preview.t.protein}g`} color={colors.protein} />
            <Metric label="Carbo" value={`${preview.t.carbs}g`} color={colors.carbs} />
            <Metric label="Gordura" value={`${preview.t.fat}g`} color={colors.fat} />
          </Row>
        </Card>
      )}

      <Button title={submitLabel} icon="checkmark" onPress={submit} />
      <Text style={[font.tiny, { textAlign: 'center' }]}>
        As recomendações são estimativas e não substituem o acompanhamento de um nutricionista ou médico.
      </Text>
    </View>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text style={[font.h2, { color }]}>{value}</Text>
      <Text style={font.tiny}>{label}</Text>
    </View>
  );
}

function OptionList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; hint: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={{
              padding: 12,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: sel ? colors.accent : colors.border,
              backgroundColor: sel ? colors.accent + '18' : colors.cardAlt,
              gap: 2,
            }}
          >
            <Text style={[font.body, { fontWeight: '700', color: sel ? colors.accent : colors.text }]}>{o.label}</Text>
            <Text style={font.tiny}>{o.hint}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
