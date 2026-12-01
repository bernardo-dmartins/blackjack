import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, font, radius } from '@/theme';
import { useTween } from './ui';

const SVG_FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, sans-serif' : undefined;

/** Anel de progresso animado com gradiente */
export function ProgressRing({
  value,
  max,
  size = 190,
  stroke = 16,
  color = colors.kcal,
  colorEnd,
  track = 'rgba(255,255,255,0.08)',
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  colorEnd?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const target = max > 0 ? Math.min(value / max, 1) : 0;
  const pct = useTween(target, 900, 0);
  const over = max > 0 && value > max * 1.02;
  const id = React.useId().replace(/:/g, '');
  const start = over ? colors.danger : color;
  const end = over ? '#FF8A65' : (colorEnd ?? color);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={start} />
            <Stop offset="1" stopColor={end} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {pct > 0.001 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={`url(#g${id})`}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - pct)}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

/** Mini anel de macro com valor no centro e rótulo embaixo */
export function MacroRing({
  label,
  value,
  target,
  color,
  size = 72,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
  size?: number;
}) {
  const shown = useTween(value, 650, 0);
  const left = Math.round(target - value);
  return (
    <View style={{ alignItems: 'center', gap: 6, flex: 1 }}>
      <ProgressRing value={value} max={target} size={size} stroke={7} color={color}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>{Math.round(shown)}</Text>
        <Text style={{ color: colors.muted, fontSize: 10, marginTop: -2 }}>/{Math.round(target)}g</Text>
      </ProgressRing>
      <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{label}</Text>
      <Text style={font.tiny}>{left > 0 ? `faltam ${left} g` : left === 0 ? 'meta batida' : `+${-left} g`}</Text>
    </View>
  );
}

/** Contador animado */
export function CountUp({ value, style, format }: { value: number; style?: object; format?: (n: number) => string }) {
  const v = useTween(value, 650, 0);
  return <Text style={style}>{format ? format(v) : Math.round(v).toLocaleString('pt-BR')}</Text>;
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
  const pct = useTween(target > 0 ? Math.min(value / target, 1) : 0, 800, 0);
  const over = target > 0 && value > target * 1.1;
  return (
    <View style={{ gap: 7, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={[font.small, { color: colors.text, fontWeight: '600' }]}>{label}</Text>
        <Text style={font.tiny}>
          <Text style={{ color: over ? colors.danger : colors.text, fontWeight: '700' }}>{Math.round(value)}</Text>/
          {Math.round(target)}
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
  track: { height: 8, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});

type BarChartProps = {
  data: { label: string; value: number }[];
  target?: number;
  height?: number;
  width: number;
  color?: string;
  secondary?: number[];
  secondaryColor?: string;
  highlightIndex?: number;
  unit?: string;
};

/** Gráfico de barras com linha de meta; as barras crescem ao aparecer e quando os dados mudam */
export function BarChart(props: BarChartProps) {
  const key = `${props.data.map((d) => d.value).join(',')}|${props.target ?? ''}`;
  return <BarChartInner key={key} {...props} />;
}

function BarChartInner({
  data,
  target,
  height = 170,
  width,
  color = colors.kcal,
  secondary,
  secondaryColor = colors.burn,
  highlightIndex,
  unit = '',
}: BarChartProps) {
  const grow = useTween(1, 700, 0);

  const padTop = 20;
  const padBottom = 24;
  const chartH = height - padTop - padBottom;
  const max = Math.max(...data.map((d) => d.value), target ?? 0, ...(secondary ?? []), 1) * 1.12;
  const slot = width / data.length;
  const bw = Math.min(slot * 0.56, 30);
  const y = (v: number) => padTop + chartH - (v / max) * chartH;
  const id = React.useId().replace(/:/g, '');

  return (
    <Svg width={width} height={height}>
      <Defs>
        <SvgGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} />
          <Stop offset="1" stopColor={color} stopOpacity={0.55} />
        </SvgGradient>
      </Defs>
      {data.map((d, i) => {
        const x = i * slot + (slot - bw) / 2;
        const full = Math.max((d.value / max) * chartH, d.value > 0 ? 4 : 0);
        const h = full * grow;
        const hl = highlightIndex === i;
        return (
          <React.Fragment key={i}>
            <Rect x={x} y={padTop} width={bw} height={chartH} rx={bw / 2.4} fill="rgba(255,255,255,0.05)" />
            {h > 0 && <Rect x={x} y={padTop + chartH - h} width={bw} height={h} rx={bw / 2.4} fill={`url(#b${id})`} />}
            {secondary && secondary[i] > 0 && (
              <Line x1={x - 3} x2={x + bw + 3} y1={y(secondary[i])} y2={y(secondary[i])} stroke={secondaryColor} strokeWidth={3} strokeLinecap="round" />
            )}
            <SvgText
              x={x + bw / 2}
              y={height - 6}
              fontSize={11}
              fontFamily={SVG_FONT}
              fontWeight={hl ? '800' : '500'}
              fill={hl ? colors.text : colors.muted}
              textAnchor="middle"
            >
              {d.label}
            </SvgText>
            {d.value > 0 && grow > 0.95 && (
              <SvgText x={x + bw / 2} y={padTop + chartH - h - 5} fontSize={9} fontFamily={SVG_FONT} fill={colors.muted} textAnchor="middle">
                {d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : `${Math.round(d.value)}${unit}`}
              </SvgText>
            )}
          </React.Fragment>
        );
      })}
      {target ? (
        <Line x1={0} x2={width} y1={y(target)} y2={y(target)} stroke={colors.text} strokeOpacity={0.3} strokeDasharray="4 5" strokeWidth={1} />
      ) : null}
    </Svg>
  );
}

/** Barra horizontal empilhada (distribuição de macros) */
export function SplitBar({ parts }: { parts: { value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <View style={{ flexDirection: 'row', height: 10, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: colors.cardAlt, gap: 2 }}>
      {parts.map((p, i) => (
        <View key={i} style={{ width: `${(p.value / total) * 100}%`, backgroundColor: p.color, borderRadius: radius.pill }} />
      ))}
    </View>
  );
}
