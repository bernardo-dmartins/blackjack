import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { QuantityEditor } from '@/components/QuantityEditor';
import { Button, ChipGroup, Empty, IconButton, Label, Screen } from '@/components/ui';
import { todayKey } from '@/lib/dates';
import { findFood } from '@/lib/findFood';
import { MEAL_LABELS, MEAL_ORDER, mealForNow } from '@/lib/labels';
import type { MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, space } from '@/theme';

export default function FoodDetail() {
  const params = useLocalSearchParams<{ id: string; meal?: MealType; date?: string; grams?: string }>();
  const { data, addEntry, toggleFavorite } = useStore();
  const food = findFood(params.id, data);
  const [grams, setGrams] = useState(params.grams ?? String(food?.servingG ? Math.round(food.servingG) : 100));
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

  const add = () => {
    addEntry({ date, meal, food, grams: Math.round(g * 10) / 10 });
    // volta para a tela inicial fechando a busca
    if (router.canDismiss()) router.dismissAll();
    else router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: food.source === 'openfoodfacts' ? 'Produto' : 'Alimento',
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
      <Screen edges={[]}>
        <View style={{ gap: 4 }}>
          <Text style={font.h2}>{food.name}</Text>
          {(food.brand || food.barcode) && (
            <Text style={font.small}>{[food.brand, food.barcode && `EAN ${food.barcode}`].filter(Boolean).join(' · ')}</Text>
          )}
        </View>
        <QuantityEditor food={food} grams={grams} onChange={setGrams} />
        <View style={{ gap: space.sm }}>
          <Label>Refeição</Label>
          <ChipGroup<MealType>
            options={MEAL_ORDER.map((m) => ({ value: m, label: MEAL_LABELS[m] }))}
            value={meal}
            onChange={setMeal}
          />
        </View>
        <Button title="Adicionar ao diário" icon="add" onPress={add} disabled={g <= 0} />
        {food.source === 'openfoodfacts' && (
          <Text style={[font.tiny, { textAlign: 'center' }]}>
            Dados colaborativos do Open Food Facts — confira com o rótulo da embalagem.
          </Text>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
