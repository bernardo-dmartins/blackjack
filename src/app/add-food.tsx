import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { FoodRow } from '@/components/FoodRow';
import { Chip, Empty, Row } from '@/components/ui';
import { todayKey } from '@/lib/dates';
import { cacheFood, searchFoods } from '@/lib/foodApi';
import { MEAL_LABELS, MEAL_ORDER, mealForNow } from '@/lib/labels';
import { searchLocalFoods } from '@/lib/localFoods';
import type { Food, MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';

type Tab = 'recentes' | 'favoritos' | 'meus';

type ListItem = { type: 'header'; title: string; key: string } | { type: 'food'; food: Food; key: string } | { type: 'status'; key: string; node: React.ReactNode };

export default function AddFoodScreen() {
  const params = useLocalSearchParams<{ meal?: MealType; date?: string }>();
  const { data, recentFoods, favoriteFoods } = useStore();
  const [meal, setMeal] = useState<MealType>(params.meal ?? mealForNow());
  const date = params.date ?? todayKey();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('recentes');
  const [apiResults, setApiResults] = useState<Food[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const local = useMemo(() => searchLocalFoods(query, data.customFoods).slice(0, 25), [query, data.customFoods]);

  const onQueryChange = (v: string) => {
    setQuery(v);
    setError(null);
    if (v.trim().length < 3) {
      setApiResults([]);
      setLoading(false);
    } else {
      setLoading(true);
    }
  };

  // busca online com atraso (debounce); estados só mudam nos callbacks assíncronos
  useEffect(() => {
    if (query.trim().length < 3) return;
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await searchFoods(query, controller.signal);
        if (!controller.signal.aborted) setApiResults(res);
      } catch {
        if (!controller.signal.aborted) setError('Não foi possível buscar online. Verifique sua conexão.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 650);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [query]);

  const open = (food: Food) => {
    cacheFood(food);
    router.push({ pathname: '/food/[id]', params: { id: food.id, meal, date } });
  };

  const items: ListItem[] = useMemo(() => {
    const out: ListItem[] = [];
    if (query.trim()) {
      if (local.length) {
        out.push({ type: 'header', title: 'Base local e meus alimentos', key: 'h-local' });
        local.forEach((f) => out.push({ type: 'food', food: f, key: `l-${f.id}` }));
      }
      out.push({ type: 'header', title: 'Open Food Facts (produtos)', key: 'h-api' });
      if (loading) {
        out.push({ type: 'status', key: 's-loading', node: <ActivityIndicator color={colors.accent} style={{ padding: 16 }} /> });
      } else if (error) {
        out.push({ type: 'status', key: 's-err', node: <Text style={[font.small, { color: colors.warn, padding: 8 }]}>{error}</Text> });
      } else if (query.trim().length < 3) {
        out.push({ type: 'status', key: 's-min', node: <Text style={[font.small, { padding: 8 }]}>Digite ao menos 3 letras para buscar online.</Text> });
      } else if (!apiResults.length) {
        out.push({ type: 'status', key: 's-none', node: <Text style={[font.small, { padding: 8 }]}>Nenhum produto encontrado online.</Text> });
      }
      const localIds = new Set(local.map((f) => f.id));
      apiResults.filter((f) => !localIds.has(f.id)).forEach((f) => out.push({ type: 'food', food: f, key: `a-${f.id}` }));
      return out;
    }
    const list = tab === 'recentes' ? recentFoods(30) : tab === 'favoritos' ? favoriteFoods() : data.customFoods;
    list.forEach((f) => out.push({ type: 'food', food: f, key: `${tab}-${f.id}` }));
    if (!list.length) {
      out.push({
        type: 'status',
        key: 'empty',
        node: (
          <Empty
            icon={tab === 'favoritos' ? 'star-outline' : tab === 'meus' ? 'create-outline' : 'time-outline'}
            title={tab === 'favoritos' ? 'Sem favoritos' : tab === 'meus' ? 'Nenhum alimento criado' : 'Nada recente'}
            text={tab === 'favoritos' ? 'Toque na estrela ao ver um alimento para favoritar.' : 'Busque um alimento acima, escaneie um código de barras ou crie o seu.'}
          />
        ),
      });
    }
    return out;
  }, [query, local, loading, error, apiResults, tab, recentFoods, favoriteFoods, data.customFoods]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: space.lg, gap: space.md, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {MEAL_ORDER.map((m) => (
            <Chip key={m} label={MEAL_LABELS[m]} selected={m === meal} onPress={() => setMeal(m)} />
          ))}
        </Row>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12 }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            autoFocus={Platform.OS !== 'web'}
            value={query}
            onChangeText={onQueryChange}
            placeholder="Buscar alimento (ex.: frango, whey, iogurte)"
            placeholderTextColor={colors.faint}
            style={{ flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12, paddingHorizontal: 8 }}
            returnKeyType="search"
            autoCorrect={false}
            keyboardAppearance="dark"
          />
          {query ? (
            <Pressable onPress={() => onQueryChange('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <Row gap={8}>
          <QuickAction icon="barcode-outline" label="Escanear" onPress={() => router.push({ pathname: '/scan', params: { meal, date } })} />
          <QuickAction icon="create-outline" label="Criar alimento" onPress={() => router.push({ pathname: '/custom-food', params: { meal, date } })} />
        </Row>
        {!query && (
          <Row gap={8}>
            <Chip label="Recentes" icon="time" selected={tab === 'recentes'} onPress={() => setTab('recentes')} />
            <Chip label="Favoritos" icon="star" selected={tab === 'favoritos'} onPress={() => setTab('favoritos')} />
            <Chip label="Meus" icon="person" selected={tab === 'meus'} onPress={() => setTab('meus')} />
          </Row>
        )}
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 60 }}
        renderItem={({ item }) => {
          if (item.type === 'header') {
            return <Text style={[font.tiny, { marginTop: space.lg, textTransform: 'uppercase', letterSpacing: 1 }]}>{item.title}</Text>;
          }
          if (item.type === 'status') return <>{item.node}</>;
          return <FoodRow food={item.food} onPress={() => open(item.food)} />;
        }}
      />
    </View>
  );
}

function QuickAction({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 10,
        borderRadius: radius.md,
        backgroundColor: colors.cardAlt,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={18} color={colors.accent} />
      <Text style={{ color: colors.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
