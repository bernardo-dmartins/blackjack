import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { Food, Macros } from '@/lib/types';
import { colors, font, space } from '@/theme';
import { PressableScale } from './ui';

const fmt = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);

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

const NAME_EMOJI: [RegExp, string][] = [
  [/whey|proteina em po|barra de proteina/, '💪'],
  [/cafe\b|cafe coado|cappuccino/, '☕'],
  [/\bovo|omelete|clara/, '🥚'],
  [/pao,? de queijo/, '🧀'],
  [/\bpao|torrada|bisnaguinha/, '🍞'],
  [/arroz|risoto/, '🍚'],
  [/feijao|lentilha|grao-de-bico|grao de bico|ervilha|soja/, '🫘'],
  [/macarr|espaguete|lasanha|nhoque/, '🍝'],
  [/pizza/, '🍕'],
  [/hamburg|sanduiche|lanche/, '🍔'],
  [/batata frita/, '🍟'],
  [/batata|mandioca|aipim|inhame|cara\b/, '🥔'],
  [/frango|peru|galinha|coxa/, '🍗'],
  [/peixe|tilapia|salmao|atum|sardinha|bacalhau|merluza|pescada|camar/, '🐟'],
  [/carne|bovin|patinho|alcatra|picanha|contrafile|costela|suin|porco|lombo|bife|acem|maminha|fraldinha|cupim|linguica|bacon/, '🥩'],
  [/queijo|requeij|ricota|cottage/, '🧀'],
  [/iogurte|leite|coalhada/, '🥛'],
  [/banana/, '🍌'],
  [/maca\b|maca,|maca /, '🍎'],
  [/laranja|tangerina|mexerica|limao/, '🍊'],
  [/morango/, '🍓'],
  [/uva/, '🍇'],
  [/abacaxi/, '🍍'],
  [/manga/, '🥭'],
  [/melancia|melao/, '🍉'],
  [/abacate/, '🥑'],
  [/acai/, '🫐'],
  [/coco/, '🥥'],
  [/brocolis|couve|alface|rucula|espinafre|agriao|repolho|acelga/, '🥬'],
  [/tomate/, '🍅'],
  [/cenoura/, '🥕'],
  [/milho|cuscuz/, '🌽'],
  [/pepino|abobrinha|chuchu|vagem|quiabo|jilo|berinjela|pimentao/, '🥒'],
  [/amendoim|castanha|nozes|amendoa|pistache|avela|macadamia/, '🥜'],
  [/azeite|oleo|manteiga|margarina/, '🫒'],
  [/chocolate|bombom|brigadeiro/, '🍫'],
  [/bolo|torta|pudim|doce|sorvete|biscoito|bolacha/, '🍰'],
  [/mel\b|acucar|geleia/, '🍯'],
  [/cerveja|chopp/, '🍺'],
  [/vinho/, '🍷'],
  [/suco|refrigerante|bebida|cha\b|agua de coco/, '🥤'],
  [/aveia|granola|cereal|quinoa|tapioca|farinha|farofa/, '🌾'],
];

const CATEGORY_EMOJI: [RegExp, string][] = [
  [/^carnes/, '🥩'],
  [/^pescados/, '🐟'],
  [/^leite/, '🥛'],
  [/^ovos/, '🥚'],
  [/^cereais/, '🌾'],
  [/^frutas/, '🍎'],
  [/^verduras/, '🥦'],
  [/^leguminosas/, '🫘'],
  [/^produtos acucarados/, '🍬'],
  [/^bebidas/, '🥤'],
  [/^nozes/, '🥜'],
  [/^gorduras/, '🫒'],
  [/^alimentos preparados/, '🍲'],
];

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Emoji que representa o alimento (pelo nome ou categoria da TACO) */
export function foodEmoji(food: Food): string | null {
  const name = norm(food.name);
  for (const [re, e] of NAME_EMOJI) if (re.test(name)) return e;
  if (food.category) {
    const c = norm(food.category);
    for (const [re, e] of CATEGORY_EMOJI) if (re.test(c)) return e;
  }
  return null;
}

const AVATAR_COLORS = [colors.protein, colors.carbs, colors.fat, colors.fiber, colors.violet, colors.water, colors.burn];

/** Foto do produto ou inicial colorida */
export function FoodAvatar({ food, size = 44 }: { food: Food; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (food.imageUrl && !failed) {
    return (
      <Image
        source={{ uri: food.imageUrl }}
        onError={() => setFailed(true)}
        style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: '#fff' }}
        resizeMode="cover"
      />
    );
  }
  const c = AVATAR_COLORS[food.name.charCodeAt(0) % AVATAR_COLORS.length];
  const emoji = foodEmoji(food);
  if (emoji) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
      </View>
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: c + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: c, fontWeight: '800', fontSize: size * 0.4 }}>{food.name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

const SOURCE_LABEL: Record<Food['source'], string | null> = {
  local: null,
  taco: 'TACO',
  openfoodfacts: null,
  custom: 'Meu',
};

/** Porção de referência para exibir calorias (porção da embalagem/medida caseira ou 100 g) */
export function referencePortion(food: Food): { grams: number; label: string } {
  if (food.servingG) return { grams: food.servingG, label: food.servingLabel ?? `${Math.round(food.servingG)} g` };
  return { grams: 100, label: '100 g' };
}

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
  const portion = referencePortion(food);
  const kcal = Math.round((food.per100g.kcal * portion.grams) / 100);
  const badge = SOURCE_LABEL[food.source];
  return (
    <PressableScale onPress={() => onPress?.()} scaleTo={0.98} style={s.row}>
      <FoodAvatar food={food} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[font.body, { fontWeight: '600' }]} numberOfLines={2}>
          {food.name}
        </Text>
        <Text style={font.tiny} numberOfLines={1}>
          {badge ? <Text style={{ color: colors.accent, fontWeight: '800' }}>{badge} · </Text> : null}
          {subtitle ?? [food.brand, portion.label].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {right ?? (
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{kcal}</Text>
          <Text style={font.tiny}>kcal</Text>
        </View>
      )}
      {!right && <Ionicons name="chevron-forward" size={16} color={colors.faint} />}
    </PressableScale>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 12,
  },
});
