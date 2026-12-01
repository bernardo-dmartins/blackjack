import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text } from 'react-native';
import { FoodRow } from '@/components/FoodRow';
import { Button, Card, Chip, Field, IconButton, Row, Screen, SectionTitle } from '@/components/ui';
import { confirmAction, notify } from '@/lib/confirm';
import { cacheFood } from '@/lib/foodApi';
import { round } from '@/lib/nutrition';
import type { MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font } from '@/theme';

const n = (s: string) => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : 0;
};

export default function CustomFood() {
  const params = useLocalSearchParams<{ meal?: MealType; date?: string; barcode?: string }>();
  const { data, saveCustomFood, removeCustomFood } = useStore();
  const [basis, setBasis] = useState<'100g' | 'porcao'>('porcao');
  const [f, setF] = useState({ name: '', brand: '', serving: '100', kcal: '', protein: '', carbs: '', fat: '', fiber: '' });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const save = () => {
    const serving = n(f.serving) || 100;
    if (!f.name.trim() || !f.kcal) {
      notify('Preencha o nome e as calorias');
      return;
    }
    const factor = basis === '100g' ? 1 : 100 / serving;
    const food = saveCustomFood({
      name: f.name.trim(),
      brand: f.brand.trim() || undefined,
      servingG: serving,
      servingLabel: `1 porção (${serving} g)`,
      barcode: params.barcode,
      per100g: {
        kcal: round(n(f.kcal) * factor),
        protein: round(n(f.protein) * factor, 1),
        carbs: round(n(f.carbs) * factor, 1),
        fat: round(n(f.fat) * factor, 1),
        fiber: round(n(f.fiber) * factor, 1),
      },
    });
    if (params.meal || params.date) {
      cacheFood(food);
      router.replace({ pathname: '/food/[id]', params: { id: food.id, meal: params.meal, date: params.date } });
    } else {
      setF({ name: '', brand: '', serving: '100', kcal: '', protein: '', carbs: '', fat: '', fiber: '' });
      notify('Alimento salvo', 'Ele aparece na busca e na aba "Meus".');
    }
  };

  const unit = basis === '100g' ? 'por 100 g' : `por porção de ${f.serving || '?'} g`;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={[]}>
        {params.barcode && (
          <Text style={font.small}>
            Produto {params.barcode} não encontrado na base. Cadastre com os dados do rótulo — da próxima vez ele será reconhecido.
          </Text>
        )}
        <Card>
          <Field label="Nome" placeholder="Ex.: Marmita de frango com batata-doce" value={f.name} onChangeText={set('name')} />
          <Field label="Marca (opcional)" value={f.brand} onChangeText={set('brand')} />
          <Field label="Tamanho da porção" keyboardType="decimal-pad" suffix="g / ml" value={f.serving} onChangeText={set('serving')} />
        </Card>
        <Card>
          <Row gap={8}>
            <Chip label="Valores por porção" selected={basis === 'porcao'} onPress={() => setBasis('porcao')} />
            <Chip label="Por 100 g" selected={basis === '100g'} onPress={() => setBasis('100g')} />
          </Row>
          <Text style={font.tiny}>Copie da tabela nutricional ({unit}).</Text>
          <Row>
            <Field label="Calorias" keyboardType="decimal-pad" suffix="kcal" value={f.kcal} onChangeText={set('kcal')} />
            <Field label="Proteínas" keyboardType="decimal-pad" suffix="g" value={f.protein} onChangeText={set('protein')} />
          </Row>
          <Row>
            <Field label="Carboidratos" keyboardType="decimal-pad" suffix="g" value={f.carbs} onChangeText={set('carbs')} />
            <Field label="Gorduras" keyboardType="decimal-pad" suffix="g" value={f.fat} onChangeText={set('fat')} />
          </Row>
          <Field label="Fibras" keyboardType="decimal-pad" suffix="g" value={f.fiber} onChangeText={set('fiber')} />
        </Card>
        <Button title={params.meal || params.date ? 'Salvar e adicionar' : 'Salvar alimento'} icon="checkmark" onPress={save} />

        {!params.meal && !params.date && data.customFoods.length > 0 && (
          <Card style={{ gap: 0 }}>
            <SectionTitle title="Meus alimentos" />
            {data.customFoods.map((c) => (
              <FoodRow
                key={c.id}
                food={c}
                right={
                  <IconButton
                    icon="trash-outline"
                    color={colors.faint}
                    size={18}
                    onPress={() => confirmAction('Apagar alimento?', c.name, () => removeCustomFood(c.id))}
                  />
                }
              />
            ))}
          </Card>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
