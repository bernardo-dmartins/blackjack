import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { QuantityEditor } from '@/components/QuantityEditor';
import { Button, ChipGroup, Empty, Label, Row, Screen } from '@/components/ui';
import { confirmAction } from '@/lib/confirm';
import { MEAL_LABELS, MEAL_ORDER } from '@/lib/labels';
import type { MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { font, space } from '@/theme';

export default function EditEntry() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, updateEntry, removeEntry, addEntry } = useStore();
  const entry = data.entries.find((e) => e.id === id);
  const [grams, setGrams] = useState(String(entry?.grams ?? 100));
  const [meal, setMeal] = useState<MealType>(entry?.meal ?? 'almoco');

  if (!entry) {
    return (
      <Screen edges={[]}>
        <Empty icon="alert-circle-outline" title="Item não encontrado" />
      </Screen>
    );
  }
  const g = parseFloat(grams.replace(',', '.')) || 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={[]}>
        <View style={{ gap: 4 }}>
          <Text style={font.h2}>{entry.food.name}</Text>
          {entry.food.brand && <Text style={font.small}>{entry.food.brand}</Text>}
        </View>
        <QuantityEditor food={entry.food} grams={grams} onChange={setGrams} />
        <View style={{ gap: space.sm }}>
          <Label>Refeição</Label>
          <ChipGroup<MealType> options={MEAL_ORDER.map((m) => ({ value: m, label: MEAL_LABELS[m] }))} value={meal} onChange={setMeal} />
        </View>
        <Button
          title="Salvar alterações"
          icon="checkmark"
          disabled={g <= 0}
          onPress={() => {
            updateEntry(entry.id, { grams: Math.round(g * 10) / 10, meal });
            router.back();
          }}
        />
        <Row>
          <Button
            style={{ flex: 1 }}
            variant="secondary"
            icon="copy-outline"
            title="Duplicar"
            onPress={() => {
              addEntry({ date: entry.date, meal, food: entry.food, grams: g });
              router.back();
            }}
          />
          <Button
            style={{ flex: 1 }}
            variant="danger"
            icon="trash-outline"
            title="Remover"
            onPress={() =>
              confirmAction('Remover item?', entry.food.name, () => {
                removeEntry(entry.id);
                router.back();
              }, 'Remover')
            }
          />
        </Row>
      </Screen>
    </KeyboardAvoidingView>
  );
}
