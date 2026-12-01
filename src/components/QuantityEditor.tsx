import React from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { num } from '@/lib/format';
import { macrosFor, round } from '@/lib/nutrition';
import type { Food } from '@/lib/types';
import { colors, font, gradients, radius, space } from '@/theme';
import { CountUp } from './charts';
import { Card, Chip, IconButton, Row } from './ui';

/** Medidas disponíveis para atalhos: caseiras, porção da embalagem e 100 g */
export function foodMeasures(food: Food): { label: string; grams: number }[] {
  const list = [...(food.measures ?? [])];
  if (food.servingG && !list.some((m) => Math.abs(m.grams - food.servingG!) < 0.5)) {
    list.unshift({ label: food.servingLabel ?? `1 porção`, grams: food.servingG });
  }
  if (!list.some((m) => m.grams === 100)) list.push({ label: '100 g', grams: 100 });
  return list;
}

export function QuantityEditor({
  food,
  grams,
  onChange,
}: {
  food: Food;
  grams: string;
  onChange: (g: string) => void;
}) {
  const g = parseFloat(grams.replace(',', '.')) || 0;
  const m = macrosFor(food, g);
  const step = g >= 100 ? 10 : 5;
  const measures = foodMeasures(food);
  const set = (v: number) => onChange(String(Math.max(0, round(v, 1))));

  return (
    <View style={{ gap: space.lg }}>
      <Card gradient={gradients.hero} style={{ alignItems: 'center', gap: space.md }}>
        <View style={{ alignItems: 'center' }}>
          <CountUp value={m.kcal} style={[font.display, { color: colors.accent }]} />
          <Text style={[font.small, { color: '#C9C6E8', marginTop: -4 }]}>kcal em {round(g)} g</Text>
        </View>
        <Row style={{ alignSelf: 'stretch', justifyContent: 'space-around' }} gap={0}>
          <Macro label="Proteína" v={m.protein} color={colors.protein} />
          <Macro label="Carbo" v={m.carbs} color={colors.carbs} />
          <Macro label="Gordura" v={m.fat} color={colors.fat} />
          <Macro label="Fibra" v={m.fiber} color={colors.fiber} />
        </Row>
      </Card>

      <View style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'center' }} gap={space.lg}>
          <IconButton icon="remove" size={22} filled={colors.card} onPress={() => set(g - step)} label="Diminuir quantidade" />
          <View style={s.qtyBox}>
            <TextInput
              value={grams}
              onChangeText={onChange}
              keyboardType="decimal-pad"
              selectTextOnFocus
              keyboardAppearance="dark"
              accessibilityLabel="Quantidade em gramas"
              style={s.qtyInput}
            />
            <Text style={s.qtyUnit}>g</Text>
          </View>
          <IconButton icon="add" size={22} color={colors.accentText} filled={colors.accent} onPress={() => set(g + step)} label="Aumentar quantidade" />
        </Row>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
          {measures.map((ms) => (
            <Chip key={`${ms.label}-${ms.grams}`} label={`${ms.label}${ms.label.endsWith(' g') ? '' : ` · ${round(ms.grams)} g`}`} selected={Math.abs(g - ms.grams) < 0.05} onPress={() => set(ms.grams)} />
          ))}
          {food.servingG ? <Chip label="2 porções" selected={Math.abs(g - food.servingG * 2) < 0.05} onPress={() => set(food.servingG! * 2)} /> : null}
        </ScrollView>
        <Text style={[font.tiny, { textAlign: 'center' }]}>
          Em 100 g: {num(food.per100g.kcal)} kcal · {num(food.per100g.protein)} g proteína · {num(food.per100g.carbs)} g carbo · {num(food.per100g.fat)} g gordura
        </Text>
      </View>
    </View>
  );
}

function Macro({ label, v, color }: { label: string; v: number; color: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <CountUp value={v} format={(n) => `${n >= 10 ? Math.round(n) : n.toFixed(1).replace('.', ',')}g`} style={{ fontSize: 20, fontWeight: '800', color }} />
      <Text style={{ color: '#A9A6C8', fontSize: 11 }}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingHorizontal: 18,
  },
  qtyInput: { color: colors.text, fontSize: 34, fontWeight: '800', textAlign: 'center', paddingVertical: 8, width: 110 },
  qtyUnit: { color: colors.muted, fontSize: 16, fontWeight: '700', marginLeft: 4 },
});
