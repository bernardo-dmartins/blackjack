import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React from 'react';
import { Platform, Text, View } from 'react-native';
import { Card, FadeIn, IconBadge, IconName, Row, Screen } from '@/components/ui';
import { confirmAction } from '@/lib/confirm';
import { ACTIVITY_LABELS, GOAL_LABELS, RESTRICTION_LABELS, SEX_LABELS, TRAINING_LABELS } from '@/lib/labels';
import { bmi, bmiLabel } from '@/lib/nutrition';
import { useStore } from '@/store/AppStore';
import { colors, font, gradients, space } from '@/theme';

export default function ProfileScreen() {
  const { data, targets, resetAll } = useStore();
  const p = data.profile;
  if (!p || !targets) return <Screen>{null}</Screen>;

  const imc = bmi(p);

  return (
    <Screen>
      <FadeIn>
        <Card gradient={gradients.hero} style={{ gap: space.lg }}>
          <Row>
            <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 26, fontWeight: '800', color: colors.accentText }}>{(p.name || 'V').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={font.h1} numberOfLines={1}>
                {p.name || 'Você'}
              </Text>
              <Text style={[font.small, { color: '#C9C6E8' }]}>
                {GOAL_LABELS[p.goal].label} · {p.weightKg} kg{p.targetWeightKg ? ` → ${p.targetWeightKg} kg` : ''}
              </Text>
            </View>
          </Row>
          <View style={{ gap: 8 }}>
            <Text style={[font.label, { color: '#A9A6C8' }]}>Metas diárias</Text>
            <Row gap={8}>
              <GoalPill value={targets.kcal} unit="kcal" color={colors.kcal} />
              <GoalPill value={targets.protein} unit="g prot" color={colors.protein} />
              <GoalPill value={targets.carbs} unit="g carbo" color={colors.carbs} />
              <GoalPill value={targets.fat} unit="g gord" color={colors.fat} />
            </Row>
          </View>
        </Card>
      </FadeIn>

      <Card onPress={() => router.push('/profile-form')}>
        <Row>
          <IconBadge icon="document-text" color={colors.violet} />
          <View style={{ flex: 1 }}>
            <Text style={font.h3}>Ficha técnica</Text>
            <Text style={font.tiny} numberOfLines={2}>
              {SEX_LABELS[p.sex]} · {p.age} anos · {p.heightCm} cm · IMC {imc.toFixed(1).replace('.', ',')} ({bmiLabel(imc).toLowerCase()}) ·{' '}
              {ACTIVITY_LABELS[p.activityLevel].label.toLowerCase()} · {p.trainingTypes.map((t) => TRAINING_LABELS[t]).join(', ') || 'sem treino'}{' '}
              {p.trainingDaysPerWeek}x/sem
              {p.restrictions.length ? ` · ${p.restrictions.map((r) => RESTRICTION_LABELS[r]).join(', ')}` : ''}
            </Text>
          </View>
          <Text style={{ color: colors.accent, fontWeight: '700' }}>Editar</Text>
        </Row>
      </Card>

      <View style={{ gap: space.sm }}>
        <MenuItem icon="sparkles" color={colors.accent} title="Meu plano e recomendações" subtitle="Baseado na sua ficha, objetivo e treino" onPress={() => router.push('/plan')} />
        <MenuItem icon="notifications" color={colors.warn} title="Notificações" subtitle={Platform.OS === 'web' ? 'Disponível só no app instalado' : data.notifications.enabled ? 'Ativadas' : 'Desativadas'} onPress={() => router.push('/notifications')} />
        <MenuItem icon="create" color={colors.fiber} title="Meus alimentos" subtitle={`${data.customFoods.length} salvos · criar novo`} onPress={() => router.push('/custom-food')} />
        <MenuItem icon="cloud-download-outline" color={colors.info} title="Backup dos dados" subtitle="Exportar ou restaurar todo o histórico" onPress={() => router.push('/backup')} />
        <MenuItem
          icon="trash"
          color={colors.danger}
          title="Apagar todos os dados"
          subtitle="Remove ficha, refeições, treinos e histórico"
          onPress={() =>
            confirmAction('Apagar tudo?', 'Essa ação não pode ser desfeita.', async () => {
              await resetAll();
              router.replace('/onboarding');
            })
          }
        />
      </View>
      <Text style={[font.tiny, { textAlign: 'center' }]}>
        Dados de alimentos: Tabela TACO (aprox.) e Open Food Facts (ODbL).{'\n'}As recomendações não substituem um nutricionista.
      </Text>
    </Screen>
  );
}

function GoalPill({ value, unit, color }: { value: number; unit: string; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)' }}>
      <Text style={{ color, fontWeight: '800', fontSize: 17 }}>{value.toLocaleString('pt-BR')}</Text>
      <Text style={{ color: '#A9A6C8', fontSize: 10 }}>{unit}</Text>
    </View>
  );
}

function MenuItem({
  icon,
  color,
  title,
  subtitle,
  onPress,
}: {
  icon: IconName;
  color: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} style={{ paddingVertical: space.md }}>
      <Row>
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={font.h3}>{title}</Text>
          <Text style={font.tiny}>{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.faint} />
      </Row>
    </Card>
  );
}
