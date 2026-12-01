import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { colors, font, radius } from '@/theme';

const SVG_FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, sans-serif' : undefined;

export function ProgressRing({
  value,
  max,
  size = 170,
  stroke = 14,
  color = colors.kcal,
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? value / max : 0;
  const over = pct > 1;
  const shown = Math.min(pct, 1);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.cardAlt} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? colors.danger : color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - shown)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function MacroBar({
  label,
  value,
  target,
  color,
  unit = 'g',
}: {
  label: string;
  value: number;
  target: number;
  color: string;
  unit?: string;
}) {
  const pct = target > 0 ? Math.min(value / target, 1) : 0;
  const over = target > 0 && value > target * 1.1;
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={[font.small, { color: colors.text, fontWeight: '600' }]}>{label}</Text>
        <Text style={font.tiny}>
          <Text style={{ color: over ? colors.danger : colors.text, fontWeight: '700' }}>{Math.round(value)}</Text>
          /{Math.round(target)}
          {unit}
        </Text>
      </View>
      <View style={bar.track}>
        <View style={[bar.fill, { width: `${pct * 100}%`, backgroundColor: over ? colors.danger : color }]} />
      </View>
    </View>
  );
}

const bar = StyleSheet.create({
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.cardAlt, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});

/** Gráfico de barras simples com linha de meta */
export function BarChart({
  data,
  target,
  height = 160,
  width,
  color = colors.kcal,
  secondary,
  secondaryColor = colors.burn,
  highlightIndex,
}: {
  data: { label: string; value: number }[];
  target?: number;
  height?: number;
  width: number;
  color?: string;
  /** série secundária (ex.: gasto) desenhada como marcador */
  secondary?: number[];
  secondaryColor?: string;
  highlightIndex?: number;
}) {
  const padTop = 18;
  const padBottom = 22;
  const chartH = height - padTop - padBottom;
  const max = Math.max(...data.map((d) => d.value), target ?? 0, ...(secondary ?? []), 1) * 1.1;
  const slot = width / data.length;
  const bw = Math.min(slot * 0.5, 28);
  const y = (v: number) => padTop + chartH - (v / max) * chartH;

  return (
    <Svg width={width} height={height}>
      {data.map((d, i) => {
        const x = i * slot + (slot - bw) / 2;
        const h = Math.max((d.value / max) * chartH, d.value > 0 ? 3 : 0);
        const overTarget = target && d.value > target * 1.1;
        const fill = d.value === 0 ? colors.cardAlt : overTarget ? colors.warn : color;
        return (
          <React.Fragment key={i}>
            <Rect x={x} y={padTop} width={bw} height={chartH} rx={6} fill={colors.cardAlt} opacity={0.5} />
            <Rect x={x} y={padTop + chartH - h} width={bw} height={h} rx={6} fill={fill} />
            {secondary && secondary[i] > 0 && (
              <Line
                x1={x - 3}
                x2={x + bw + 3}
                y1={y(secondary[i])}
                y2={y(secondary[i])}
                stroke={secondaryColor}
                strokeWidth={3}
                strokeLinecap="round"
              />
            )}
            <SvgText
              x={x + bw / 2}
              y={height - 6}
              fontSize={11}
              fontFamily={SVG_FONT}
              fontWeight={highlightIndex === i ? '700' : '400'}
              fill={highlightIndex === i ? colors.text : colors.muted}
              textAnchor="middle"
            >
              {d.label}
            </SvgText>
            {d.value > 0 && (
              <SvgText x={x + bw / 2} y={padTop + chartH - h - 4} fontSize={9} fontFamily={SVG_FONT} fill={colors.muted} textAnchor="middle">
                {d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : Math.round(d.value)}
              </SvgText>
            )}
          </React.Fragment>
        );
      })}
      {target ? (
        <Line
          x1={0}
          x2={width}
          y1={y(target)}
          y2={y(target)}
          stroke={colors.text}
          strokeOpacity={0.35}
          strokeDasharray="4 4"
          strokeWidth={1}
        />
      ) : null}
    </Svg>
  );
}

/** Barra horizontal empilhada (distribuição de macros) */
export function SplitBar({ parts }: { parts: { value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <View style={{ flexDirection: 'row', height: 10, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: colors.cardAlt }}>
      {parts.map((p, i) => (
        <View key={i} style={{ width: `${(p.value / total) * 100}%`, backgroundColor: p.color }} />
      ))}
    </View>
  );
}
