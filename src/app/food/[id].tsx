import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FoodAvatar } from '@/components/FoodRow';
import { foodMeasures, QuantityEditor } from '@/components/QuantityEditor';
import { Button, Chip, Empty, IconButton, Label, Row, Screen } from '@/components/ui';
import { todayKey } from '@/lib/dates';
import { findFood } from '@/lib/findFood';
import { MEAL_LABELS, MEAL_ORDER, mealForNow } from '@/lib/labels';
import { macrosFor } from '@/lib/nutrition';
import type { MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, space } from '@/theme';

const SOURCE_TEXT = {
  local: 'Base do app (valores da TACO)',
  taco: 'Tabela TACO · NEPA/UNICAMP',
  openfoodfacts: 'Open Food Facts · confira com o rótulo',
  custom: 'Criado por você',
} as const;

export default function FoodDetail() {
  const params = useLocalSearchParams<{ id: string; meal?: MealType; date?: string; grams?: string }>();
  const { data, addEntry, toggleFavorite } = useStore();
  const food = findFood(params.id, data);
  const [grams, setGrams] = useState(() => {
    if (params.grams) return params.grams;
    const first = food ? foodMeasures(food)[0] : undefined;
    return String(first ? Math.round(first.grams * 10) / 10 : 100);
  });
  const [meal, setMeal] = useState<MealType>(params.meal ?? mealForNow());
  const date = params.date ?? todayKey();

  if (!food) {
    return (
      <Screen edges={[]}>
        <Empty icon="alert-circle-outline" title="Alimento não encontrado" />
      </Screen>
    );
  }

  const isFav = data.favorites.includes(food.id);
  const g = parseFloat(grams.replace(',', '.')) || 0;
  const kcal = macrosFor(food, g).kcal;

  const add = () => {
    addEntry({ date, meal, food, grams: Math.round(g * 10) / 10 });
    if (router.canDismiss()) router.dismissAll();
    else router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <IconButton
              icon={isFav ? 'star' : 'star-outline'}
              color={isFav ? colors.warn : colors.text}
              onPress={() => toggleFavorite(food)}
              label="Favoritar"
            />
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Row style={{ alignItems: 'flex-start' }}>
          <FoodAvatar food={food} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={font.h2}>{food.name}</Text>
            <Text style={font.small}>{[food.brand, SOURCE_TEXT[food.source]].filter(Boolean).join(' · ')}</Text>
          </View>
        </Row>
        <QuantityEditor food={food} grams={grams} onChange={setGrams} />
        <View style={{ gap: space.sm }}>
          <Label>Refeição</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>
            {MEAL_ORDER.map((m) => (
              <Chip key={m} label={MEAL_LABELS[m]} selected={meal === m} onPress={() => setMeal(m)} />
            ))}
          </ScrollView>
        </View>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={s.footer}>
        <Button title={`Adicionar ao diário · ${kcal} kcal`} icon="add" onPress={add} disabled={g <= 0} />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  footer: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.md,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
