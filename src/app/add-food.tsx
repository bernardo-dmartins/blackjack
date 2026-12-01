import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FoodRow } from '@/components/FoodRow';
import { Button, Chip, Empty, PressableScale, Segmented } from '@/components/ui';
import { todayKey } from '@/lib/dates';
import { cacheFood, searchFoods, SearchError } from '@/lib/foodApi';
import { MEAL_LABELS, MEAL_ORDER, mealForNow } from '@/lib/labels';
import { searchLocalFoods } from '@/lib/localFoods';
import type { Food, MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';

type Tab = 'recentes' | 'favoritos' | 'meus';

type ListItem =
  | { type: 'header'; title: string; key: string; right?: string }
  | { type: 'food'; food: Food; key: string }
  | { type: 'status'; key: string; node: React.ReactNode };

function errorMessage(e: unknown): string {
  if (e instanceof SearchError) return `Não foi possível buscar marcas agora (${e.message}).`;
  return 'Não foi possível buscar marcas agora.';
}

export default function AddFoodScreen() {
  const params = useLocalSearchParams<{ meal?: MealType; date?: string }>();
  const { data, recentFoods, favoriteFoods } = useStore();
  const [meal, setMeal] = useState<MealType>(params.meal ?? mealForNow());
  const date = params.date ?? todayKey();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('recentes');
  const [apiResults, setApiResults] = useState<Food[]>([]);
  const [apiBrazil, setApiBrazil] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const local = useMemo(() => searchLocalFoods(query, data.customFoods, 30), [query, data.customFoods]);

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
        if (!controller.signal.aborted) {
          setApiResults(res.foods);
          setApiBrazil(res.brazil);
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(errorMessage(e));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 550);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [query, attempt]);

  const retry = () => {
    setError(null);
    setLoading(true);
    setAttempt((a) => a + 1);
  };

  const open = (food: Food) => {
    cacheFood(food);
    router.push({ pathname: '/food/[id]', params: { id: food.id, meal, date } });
  };

  const items: ListItem[] = useMemo(() => {
    const out: ListItem[] = [];
    if (query.trim()) {
      out.push({ type: 'header', title: 'Alimentos', right: local.length ? `${local.length}` : undefined, key: 'h-local' });
      if (local.length) local.forEach((f) => out.push({ type: 'food', food: f, key: `l-${f.id}` }));
      else out.push({ type: 'status', key: 's-local-none', node: <Text style={[font.small, s.status]}>Nada na base de alimentos.</Text> });

      out.push({ type: 'header', title: 'Produtos e marcas', right: apiResults.length ? `${apiResults.length}` : undefined, key: 'h-api' });
      if (apiResults.length && !apiBrazil && !loading) {
        out.push({
          type: 'status',
          key: 's-world',
          node: <Text style={[font.tiny, { paddingTop: 4 }]}>Nenhum produto brasileiro encontrado — mostrando de outros países.</Text>,
        });
      }
      const localIds = new Set(local.map((f) => f.id));
      apiResults.filter((f) => !localIds.has(f.id)).forEach((f) => out.push({ type: 'food', food: f, key: `a-${f.id}` }));
      if (loading) {
        out.push({
          type: 'status',
          key: 's-loading',
          node: (
            <View style={[s.status, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
              <ActivityIndicator color={colors.accent} />
              <Text style={font.small}>Buscando marcas…</Text>
            </View>
          ),
        });
      } else if (error) {
        out.push({
          type: 'status',
          key: 's-err',
          node: (
            <View style={s.errorBox}>
              <Ionicons name="cloud-offline-outline" size={20} color={colors.warn} />
              <Text style={[font.small, { color: colors.text, flex: 1 }]}>{error}</Text>
              <Button small variant="secondary" title="Tentar de novo" onPress={retry} />
            </View>
          ),
        });
      } else if (query.trim().length < 3) {
        out.push({ type: 'status', key: 's-min', node: <Text style={[font.small, s.status]}>Digite ao menos 3 letras para buscar marcas.</Text> });
      } else if (!apiResults.length) {
        out.push({ type: 'status', key: 's-none', node: <Text style={[font.small, s.status]}>Nenhum produto encontrado. Tente outro nome ou escaneie o código de barras.</Text> });
      }
      out.push({
        type: 'status',
        key: 's-create',
        node: (
          <PressableScale onPress={() => router.push({ pathname: '/custom-food', params: { meal, date } })} style={s.createRow}>
            <Ionicons name="add-circle" size={22} color={colors.accent} />
            <Text style={{ color: colors.text, fontWeight: '700' }}>Não achou? Cadastre &quot;{query.trim()}&quot;</Text>
          </PressableScale>
        ),
      });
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
            icon={tab === 'favoritos' ? 'star-outline' : tab === 'meus' ? 'create-outline' : 'search'}
            title={tab === 'favoritos' ? 'Sem favoritos ainda' : tab === 'meus' ? 'Nenhum alimento criado' : 'O que você comeu?'}
            text={
              tab === 'favoritos'
                ? 'Toque na estrela ao ver um alimento para favoritar.'
                : tab === 'meus'
                  ? 'Crie alimentos com a tabela nutricional do rótulo.'
                  : 'Busque entre ~700 alimentos e milhares de produtos de marcas, ou escaneie o código de barras.'
            }
          />
        ),
      });
    }
    if (tab === 'meus') {
      out.push({
        type: 'status',
        key: 'create',
        node: (
          <PressableScale onPress={() => router.push({ pathname: '/custom-food', params: { meal, date } })} style={s.createRow}>
            <Ionicons name="add-circle" size={22} color={colors.accent} />
            <Text style={{ color: colors.text, fontWeight: '700' }}>Criar alimento</Text>
          </PressableScale>
        ),
      });
    }
    return out;
  }, [query, local, loading, error, apiResults, apiBrazil, tab, recentFoods, favoriteFoods, data.customFoods, meal, date]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: space.md, gap: space.md }}>
        <View style={[s.searchBar, { marginHorizontal: space.lg }]}>
          <Ionicons name="search" size={20} color={colors.muted} />
          <TextInput
            autoFocus={Platform.OS !== 'web'}
            value={query}
            onChangeText={onQueryChange}
            placeholder="Buscar alimento ou marca"
            placeholderTextColor={colors.faint}
            style={s.searchInput}
            returnKeyType="search"
            autoCorrect={false}
            keyboardAppearance="dark"
          />
          {query ? (
            <Pressable onPress={() => onQueryChange('')} hitSlop={8} accessibilityLabel="Limpar busca">
              <Ionicons name="close-circle" size={20} color={colors.muted} />
            </Pressable>
          ) : null}
          <PressableScale
            onPress={() => router.push({ pathname: '/scan', params: { meal, date } })}
            scaleTo={0.9}
            accessibilityLabel="Escanear código de barras"
            style={s.scanBtn}
          >
            <Ionicons name="barcode-outline" size={20} color={colors.accentText} />
          </PressableScale>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.lg }}>
          {MEAL_ORDER.map((m) => (
            <Chip key={m} label={MEAL_LABELS[m]} selected={m === meal} onPress={() => setMeal(m)} />
          ))}
        </ScrollView>
        {!query && (
          <View style={{ paddingHorizontal: space.lg }}>
            <Segmented<Tab>
              value={tab}
              onChange={setTab}
              options={[
                { value: 'recentes', label: 'Recentes' },
                { value: 'favoritos', label: 'Favoritos' },
                { value: 'meus', label: 'Meus' },
              ]}
            />
          </View>
        )}
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 60, paddingTop: space.sm }}
        renderItem={({ item }) => {
          if (item.type === 'header') {
            return (
              <View style={s.header}>
                <Text style={font.label}>{item.title}</Text>
                {item.right && <Text style={font.tiny}>{item.right}</Text>}
              </View>
            );
          }
          if (item.type === 'status') return <>{item.node}</>;
          return <FoodRow food={item.food} onPress={() => open(item.food)} />;
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingLeft: 14,
    paddingRight: 6,
    height: 54,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 17, paddingVertical: 12, minWidth: 0 },
  scanBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.lg, marginBottom: 2 },
  status: { paddingVertical: 12 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.warn + '14',
  },
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    marginTop: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
});
