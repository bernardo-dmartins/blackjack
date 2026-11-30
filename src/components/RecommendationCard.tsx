import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Text, View } from 'react-native';
import type { Recommendation } from '@/lib/recommendations';
import { colors, font, radius, toneColor } from '@/theme';
import type { IconName } from './ui';

export function RecommendationCard({
  rec,
  onPickFood,
}: {
  rec: Recommendation;
  onPickFood?: (foodId: string, grams: number) => void;
}) {
  const c = toneColor[rec.tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 12,
        padding: 14,
        borderRadius: radius.md,
        backgroundColor: c + '14',
        borderWidth: 1,
        borderColor: c + '40',
      }}
    >
      <Ionicons name={rec.icon as IconName} size={20} color={c} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[font.body, { fontWeight: '700' }]}>{rec.title}</Text>
        <Text style={[font.small, { color: colors.text, opacity: 0.85 }]}>{rec.text}</Text>
        {rec.suggestions?.map((s) => (
          <Text
            key={s.food.id}
            onPress={onPickFood ? () => onPickFood(s.food.id, s.grams) : undefined}
            style={[font.small, { color: c, fontWeight: '600' }]}
          >
            • {s.food.name}: {s.label}
            {onPickFood ? '  ＋' : ''}
          </Text>
        ))}
      </View>
    </View>
  );
}
