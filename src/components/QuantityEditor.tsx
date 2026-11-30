import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { macrosFor, round } from '@/lib/nutrition';
import type { Food } from '@/lib/types';
import { colors, font, space } from '@/theme';
import { Card, Chip, Field, Row } from './ui';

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
  const presets = Array.from(
    new Set([food.servingG ? round(food.servingG) : null, 30, 50, 100, 150, 200].filter((x): x is number => !!x)),
  );

  return (
    <View style={{ gap: space.lg }}>
      <Card>
        <Field label="Quantidade" keyboardType="decimal-pad" suffix="g / ml" value={grams} onChangeText={onChange} selectTextOnFocus />
        <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
          {food.servingG ? (
            <>
              <Chip label={`½ porção`} onPress={() => onChange(String(round(food.servingG! / 2)))} />
              <Chip label={`1 porção (${food.servingLabel ?? `${round(food.servingG)} g`})`} selected={g === round(food.servingG)} onPress={() => onChange(String(round(food.servingG!)))} />
              <Chip label={`2 porções`} onPress={() => onChange(String(round(food.servingG! * 2)))} />
            </>
          ) : null}
          {presets.map((p) => (
            <Chip key={p} label={`${p} g`} selected={g === p} onPress={() => onChange(String(p))} />
          ))}
        </ScrollView>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={font.h3}>Valores para {round(g)} g</Text>
          <Text style={[font.h2, { color: colors.kcal }]}>{m.kcal} kcal</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Macro label="Proteína" v={m.protein} color={colors.protein} />
          <Macro label="Carbo" v={m.carbs} color={colors.carbs} />
          <Macro label="Gordura" v={m.fat} color={colors.fat} />
          <Macro label="Fibra" v={m.fiber} color={colors.fiber} />
        </Row>
        <Text style={font.tiny}>
          Por 100 g: {food.per100g.kcal} kcal · P {food.per100g.protein} · C {food.per100g.carbs} · G {food.per100g.fat}
        </Text>
      </Card>
    </View>
  );
}

function Macro({ label, v, color }: { label: string; v: number; color: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text style={[font.h2, { color }]}>{v}g</Text>
      <Text style={font.tiny}>{label}</Text>
    </View>
  );
}
