/**
 * Paleta: fundo grafite profundo, acento verde-limão vibrante para ações
 * e cores próprias para cada macro. Destaques com gradiente violeta.
 */
export const colors = {
  bg: '#0B0B10',
  card: '#15151D',
  cardAlt: '#1E1E29',
  border: '#272734',
  text: '#F4F4F8',
  muted: '#9A9AAE',
  faint: '#5E5E72',

  accent: '#C5F04A',
  accentText: '#151B04',
  accentDim: '#C5F04A1F',
  violet: '#8B7CFF',

  danger: '#FF5A5F',
  warn: '#FFB547',
  info: '#5EA2FF',

  kcal: '#C5F04A',
  protein: '#5EA2FF',
  carbs: '#FFB547',
  fat: '#FF6B9A',
  fiber: '#4FE0B0',
  water: '#40C4FF',
  burn: '#FF7A45',
};

/** Gradientes (início → fim) */
export const gradients = {
  hero: ['#2A2363', '#17162B'] as const,
  accent: ['#D8FA6B', '#9EE03A'] as const,
  burn: ['#FF9A5A', '#FF5A5F'] as const,
  water: ['#5ED3FF', '#2E8BFF'] as const,
};

export const toneColor = {
  good: colors.accent,
  warn: colors.warn,
  info: colors.info,
} as const;

export const radius = { sm: 10, md: 14, lg: 22, xl: 28, pill: 999 };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const font = {
  display: { fontSize: 44, fontWeight: '800' as const, color: colors.text, letterSpacing: -1.5 },
  h1: { fontSize: 28, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.6 },
  h2: { fontSize: 20, fontWeight: '700' as const, color: colors.text, letterSpacing: -0.3 },
  h3: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.muted },
  tiny: { fontSize: 11, color: colors.muted },
  label: { fontSize: 11, color: colors.muted, fontWeight: '700' as const, letterSpacing: 1, textTransform: 'uppercase' as const },
};
