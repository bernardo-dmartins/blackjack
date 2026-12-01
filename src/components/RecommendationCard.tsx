import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { Recommendation } from '@/lib/recommendations';
import { colors, font, radius, space, toneColor } from '@/theme';
import { IconName, PressableScale } from './ui';

export function RecommendationCard({
  rec,
  onPickFood,
  maxSuggestions = 3,
}: {
  rec: Recommendation;
  onPickFood?: (foodId: string, grams: number) => void;
  maxSuggestions?: number;
}) {
  const c = toneColor[rec.tone];
  return (
    <View style={{ gap: 10, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.card, flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: c + '24', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={rec.icon as IconName} size={18} color={c} />
        </View>
        <Text style={[font.h3, { flex: 1 }]} numberOfLines={2}>
          {rec.title}
        </Text>
      </View>
      <Text style={[font.small, { color: colors.text, opacity: 0.8, lineHeight: 19 }]}>{rec.text}</Text>
      {rec.suggestions && rec.suggestions.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {rec.suggestions.slice(0, maxSuggestions).map((s) => (
            <PressableScale
              key={s.food.id}
              onPress={() => onPickFood?.(s.food.id, s.grams)}
              scaleTo={0.94}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 11, borderRadius: radius.pill, backgroundColor: c + '1C' }}
            >
              <Text style={{ color: c, fontWeight: '700', fontSize: 12 }} numberOfLines={1}>
                {s.food.name} · {s.grams} g
              </Text>
              {onPickFood && <Ionicons name="add" size={14} color={c} />}
            </PressableScale>
          ))}
        </View>
      )}
    </View>
  );
}

/** Carrossel de dicas: uma por vez, deslizando para o lado */
export function TipsCarousel({
  recs,
  width,
  onPickFood,
}: {
  recs: Recommendation[];
  width: number;
  onPickFood?: (foodId: string, grams: number) => void;
}) {
  const [page, setPage] = useState(0);
  if (!recs.length || width <= 0) return null;
  return (
    <View style={{ gap: 10 }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={32}
      >
        {recs.map((r) => (
          <View key={r.id} style={{ width }}>
            <RecommendationCard rec={r} onPickFood={onPickFood} />
          </View>
        ))}
      </ScrollView>
      {recs.length > 1 && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          {recs.map((r, i) => (
            <View
              key={r.id}
              style={{ width: i === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? colors.accent : colors.border }}
            />
          ))}
        </View>
      )}
    </View>
  );
}
