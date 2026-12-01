import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { colors, font, gradients, radius, space } from '@/theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/** Anima um número até o valor alvo (para contadores e anéis). `initial` define o valor no primeiro render. */
export function useTween(target: number, duration = 650, initial?: number): number {
  const [value, setValue] = useState(initial ?? target);
  const from = useRef(initial ?? target);
  const current = useRef(initial ?? target);
  useEffect(() => {
    from.current = current.current;
    if (from.current === target) return;
    let raf = 0;
    const start = Date.now();
    const step = () => {
      const t = Math.min((Date.now() - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = from.current + (target - from.current) * eased;
      current.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

const OUTER_KEYS = new Set([
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'width', 'height', 'minWidth', 'maxWidth',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'position', 'top', 'bottom', 'left', 'right', 'zIndex', 'opacity',
]);

/** Pressable com leve encolhimento ao tocar */
export function PressableScale({
  children,
  style,
  onPress,
  scaleTo = 0.97,
  haptic = true,
  ...rest
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scaleTo?: number; haptic?: boolean }) {
  const [scale] = useState(() => new Animated.Value(1));
  const to = (v: number) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: Platform.OS !== 'web', speed: 40, bounciness: 6 }).start();
  // propriedades de posicionamento ficam no Pressable (que é o filho real do layout pai)
  const flat = (StyleSheet.flatten(style) ?? {}) as ViewStyle & Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) {
    if (OUTER_KEYS.has(k)) outer[k] = v;
    else inner[k] = v;
  }
  if ('flex' in outer || 'flexGrow' in outer || 'height' in outer) inner.flexGrow = 1;
  return (
    <Pressable
      {...rest}
      style={outer as ViewStyle}
      onPressIn={(e) => {
        to(scaleTo);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        rest.onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) tap();
        onPress?.(e);
      }}
    >
      <Animated.View style={[inner as ViewStyle, { transform: [{ scale }] }]}>{children as React.ReactNode}</Animated.View>
    </Pressable>
  );
}

/** Entrada suave (fade + subida) */
export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, delay, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
  footer,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }, contentStyle]}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  gradient,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  gradient?: readonly [string, string, ...string[]];
}) {
  const inner = gradient ? (
    <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, styles.cardGradient, style]}>
      {children}
    </LinearGradient>
  ) : (
    <View style={[styles.card, style]}>{children}</View>
  );
  if (!onPress) return inner;
  return <PressableScale onPress={onPress}>{inner}</PressableScale>;
}

export function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={font.h2}>{title}</Text>
      {right}
    </View>
  );
}

export function Button({
  title,
  onPress,
  icon,
  variant = 'primary',
  disabled,
  loading,
  style,
  small,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const fg = { primary: colors.accentText, secondary: colors.text, ghost: colors.accent, danger: colors.danger }[variant];
  const content = loading ? (
    <ActivityIndicator color={fg} />
  ) : (
    <>
      {icon && <Ionicons name={icon} size={small ? 16 : 19} color={fg} />}
      <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
    </>
  );
  const base = [styles.button, small && styles.buttonSmall];
  return (
    <PressableScale
      disabled={disabled || loading}
      onPress={onPress}
      style={[{ opacity: disabled ? 0.4 : 1, borderRadius: radius.md }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={gradients.accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={base}>
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            base,
            variant === 'secondary' && { backgroundColor: colors.cardAlt },
            variant === 'danger' && { backgroundColor: colors.danger + '1F' },
          ]}
        >
          {content}
        </View>
      )}
    </PressableScale>
  );
}

export function IconButton({
  icon,
  onPress,
  color = colors.text,
  size = 22,
  style,
  label,
  filled,
}: {
  icon: IconName;
  onPress: () => void;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  label?: string;
  /** fundo circular */
  filled?: string;
}) {
  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={10}
      onPress={onPress}
      scaleTo={0.88}
      style={[
        styles.iconButton,
        filled && { backgroundColor: filled, width: size + 18, height: size + 18, borderRadius: (size + 18) / 2 },
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={color} />
    </PressableScale>
  );
}

/** Botão flutuante principal */
export function Fab({ onPress, icon = 'add', label }: { onPress: () => void; icon?: IconName; label: string }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.9} accessibilityLabel={label} accessibilityRole="button" style={styles.fab}>
      <LinearGradient colors={gradients.accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabInner}>
        <Ionicons name={icon} size={30} color={colors.accentText} />
      </LinearGradient>
    </PressableScale>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  color = colors.accent,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  color?: string;
}) {
  return (
    <PressableScale onPress={() => onPress?.()} scaleTo={0.94} style={[styles.chip, selected && { backgroundColor: color, borderColor: color }]}>
      {icon && <Ionicons name={icon} size={14} color={selected ? colors.accentText : colors.muted} />}
      <Text style={[styles.chipText, selected && { color: colors.accentText }]}>{label}</Text>
    </PressableScale>
  );
}

export function ChipGroup<T extends string | number>({
  options,
  value,
  onChange,
  multi,
}: {
  options: { value: T; label: string; icon?: IconName }[];
  value: T | T[];
  onChange: (v: T) => void;
  multi?: boolean;
}) {
  const isSel = (v: T) => (multi ? (value as T[]).includes(v) : value === v);
  return (
    <View style={styles.chipGroup}>
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} icon={o.icon} selected={isSel(o.value)} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

/** Controle segmentado com indicador deslizante */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const [w, setW] = useState(0);
  const idx = Math.max(options.findIndex((o) => o.value === value), 0);
  const [x] = useState(() => new Animated.Value(idx));
  useEffect(() => {
    Animated.spring(x, { toValue: idx, useNativeDriver: Platform.OS !== 'web', speed: 20, bounciness: 4 }).start();
  }, [idx, x]);
  const seg = w / options.length;
  return (
    <View style={styles.segmented} onLayout={(e) => setW(e.nativeEvent.layout.width - 8)}>
      {w > 0 && (
        <Animated.View
          style={[
            styles.segmentedThumb,
            { width: seg, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, seg] }) }] },
          ]}
        />
      )}
      {options.map((o) => (
        <Pressable
          key={o.value}
          onPress={() => {
            tap();
            onChange(o.value);
          }}
          style={styles.segmentedItem}
        >
          <Text style={[styles.segmentedText, o.value === value && { color: colors.text }]} numberOfLines={1}>
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Field({
  label,
  suffix,
  hint,
  ...props
}: TextInputProps & { label: string; suffix?: string; hint?: string }) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput placeholderTextColor={colors.faint} style={styles.input} keyboardAppearance="dark" {...props} />
        {suffix && <Text style={styles.suffix}>{suffix}</Text>}
      </View>
      {hint && <Text style={font.tiny}>{hint}</Text>}
    </View>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Row({ children, style, gap = space.md }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Stat({
  label,
  value,
  unit,
  color = colors.text,
  icon,
}: {
  label: string;
  value: string | number;
  unit?: string;
  color?: string;
  icon?: IconName;
}) {
  return (
    <View style={styles.stat}>
      <Row gap={6}>
        {icon && <Ionicons name={icon} size={13} color={color === colors.text ? colors.muted : color} />}
        <Text style={font.tiny}>{label}</Text>
      </Row>
      <Text style={[styles.statValue, { color }]}>
        {value}
        {unit ? <Text style={styles.statUnit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

export function Empty({ icon, title, text }: { icon: IconName; title: string; text?: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.muted} />
      </View>
      <Text style={[font.h3, { color: colors.text }]}>{title}</Text>
      {text && <Text style={[font.small, { textAlign: 'center' }]}>{text}</Text>}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 99,
  format = (v: number) => String(v),
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  format?: (v: number) => string;
}) {
  return (
    <Row gap={space.sm}>
      <IconButton icon="remove" color={colors.text} size={18} filled={colors.cardAlt} onPress={() => onChange(Math.max(min, value - step))} />
      <Text style={[font.h3, { minWidth: 64, textAlign: 'center' }]}>{format(value)}</Text>
      <IconButton icon="add" color={colors.accentText} size={18} filled={colors.accent} onPress={() => onChange(Math.min(max, value + step))} />
    </Row>
  );
}

/** Ícone em círculo colorido */
export function IconBadge({ icon, color, size = 36 }: { icon: IconName; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2.6, backgroundColor: color + '24', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: space.lg, paddingBottom: 120 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    overflow: 'hidden',
  },
  cardGradient: { backgroundColor: 'transparent' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xs },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: radius.md,
  },
  buttonSmall: { paddingVertical: 9, paddingHorizontal: 14 },
  buttonText: { fontSize: 16, fontWeight: '800' },
  iconButton: { padding: 2, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', right: 20, bottom: 24, borderRadius: 32, shadowColor: colors.accent, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  fabInner: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  chipGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segmented: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.md, padding: 4 },
  segmentedThumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: radius.sm, backgroundColor: colors.cardAlt },
  segmentedItem: { flex: 1, paddingVertical: 9, alignItems: 'center' },
  segmentedText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardAlt,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 13, minWidth: 0 },
  suffix: { color: colors.muted, fontSize: 14, marginLeft: 6 },
  stat: { flex: 1, gap: 4 },
  statValue: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  statUnit: { fontSize: 12, fontWeight: '600', color: colors.muted },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 28, paddingHorizontal: 16 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
});
