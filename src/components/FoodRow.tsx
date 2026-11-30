import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Food, Macros } from '@/lib/types';
import { colors, font, space } from '@/theme';
import { tap } from './ui';

export function MacroInline({ m, compact }: { m: Macros; compact?: boolean }) {
  return (
    <Text style={font.tiny} numberOfLines={1}>
      <Text style={{ color: colors.protein }}>P {fmt(m.protein)}</Text>
      {'  '}
      <Text style={{ color: colors.carbs }}>C {fmt(m.carbs)}</Text>
      {'  '}
      <Text style={{ color: colors.fat }}>G {fmt(m.fat)}</Text>
      {!compact && m.fiber > 0 ? (
        <>
          {'  '}
          <Text style={{ color: colors.fiber }}>F {fmt(m.fiber)}</Text>
        </>
      ) : null}
    </Text>
  );
}

const fmt = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);

const SOURCE_BADGE: Record<Food['source'], { label: string; color: string }> = {
  local: { label: 'TACO', color: colors.accent },
  openfoodfacts: { label: 'OFF', color: colors.info },
  custom: { label: 'Meu', color: colors.fiber },
};

export function FoodRow({
  food,
  onPress,
  right,
  subtitle,
}: {
  food: Food;
  onPress?: () => void;
  right?: React.ReactNode;
  subtitle?: string;
}) {
  const badge = SOURCE_BADGE[food.source];
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
    >
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[font.body, { fontWeight: '600' }]} numberOfLines={2}>
          {food.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={[s.badge, { color: badge.color, borderColor: badge.color + '55' }]}>{badge.label}</Text>
          <Text style={font.tiny} numberOfLines={1}>
            {subtitle ?? [food.brand, `${food.per100g.kcal} kcal/100g`].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <MacroInline m={food.per100g} compact />
      </View>
      {right ?? <Ionicons name="add-circle" size={28} color={colors.accent} />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  badge: {
    fontSize: 9,
    fontWeight: '800',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    overflow: 'hidden',
  },
});
