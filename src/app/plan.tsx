import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { RecommendationCard } from '@/components/RecommendationCard';
import { Button, Card, IconName, Row, Screen, SectionTitle } from '@/components/ui';
import { todayKey } from '@/lib/dates';
import { dayTotals } from '@/lib/nutrition';
import { buildPlan, dailyRecommendations } from '@/lib/recommendations';
import { useStore } from '@/store/AppStore';
import { colors, font, space } from '@/theme';

export default function PlanScreen() {
  const { data, targets } = useStore();
  const p = data.profile;
  const today = todayKey();

  const plan = useMemo(() => (p ? buildPlan(p) : null), [p]);
  const recs = useMemo(() => {
    if (!p || !targets) return [];
    const entries = data.entries.filter((e) => e.date === today);
    return dailyRecommendations({
      profile: p,
      targets,
      totals: dayTotals(data.entries, today),
      workouts: data.workouts.filter((w) => w.date === today),
      waterMl: data.water[today] ?? 0,
      mealsLogged: Array.from(new Set(entries.map((e) => e.meal))),
      isToday: true,
    });
  }, [p, targets, data, today]);

  if (!p || !plan) return <Screen edges={[]}>{null}</Screen>;

  return (
    <Screen edges={[]}>
      <View style={{ gap: space.sm }}>
        <SectionTitle title="Para hoje" />
        {recs.map((r) => (
          <RecommendationCard
            key={r.id}
            rec={r}
            onPickFood={(id, grams) => router.push({ pathname: '/food/[id]', params: { id, grams: String(grams), date: today } })}
          />
        ))}
      </View>

      {plan.sections.map((s) => (
        <Card key={s.title}>
          <Row gap={10}>
            <Ionicons name={s.icon as IconName} size={18} color={colors.accent} />
            <Text style={[font.h3, { flex: 1 }]}>{s.title}</Text>
          </Row>
          {s.items.map((it, i) => (
            <Row key={i} gap={8} style={{ alignItems: 'flex-start' }}>
              <Text style={{ color: colors.accent, marginTop: 1 }}>•</Text>
              <Text style={[font.small, { color: colors.text, flex: 1, lineHeight: 19 }]}>{it}</Text>
            </Row>
          ))}
        </Card>
      ))}

      <Button variant="secondary" icon="create" title="Atualizar ficha técnica" onPress={() => router.push('/profile-form')} />
      <Text style={[font.tiny, { textAlign: 'center' }]}>
        Estimativas baseadas em fórmulas validadas (Mifflin-St Jeor / Katch-McArdle e MET). Para condições de saúde
        específicas, procure um nutricionista.
      </Text>
    </Screen>
  );
}
