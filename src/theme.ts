export const colors = {
  bg: '#0E1116',
  card: '#171B22',
  cardAlt: '#1E232C',
  border: '#262C37',
  text: '#F2F4F7',
  muted: '#8A94A6',
  faint: '#5A6474',
  accent: '#3DDC97',
  accentDim: '#1D3B30',
  danger: '#FF5C5C',
  warn: '#FFB547',
  info: '#5B9CFF',
  kcal: '#3DDC97',
  protein: '#5B9CFF',
  carbs: '#FFB547',
  fat: '#FF6B8B',
  fiber: '#A78BFA',
  water: '#38BDF8',
  burn: '#FF8A4C',
};

export const toneColor = {
  good: colors.accent,
  warn: colors.warn,
  info: colors.info,
} as const;

export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const font = {
  h1: { fontSize: 28, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.muted },
  tiny: { fontSize: 11, color: colors.muted },
};
