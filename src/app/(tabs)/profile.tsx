import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React from 'react';
import { Share, Text, View } from 'react-native';
import { Card, Divider, IconName, Row, Screen, SectionTitle, Stat } from '@/components/ui';
import { confirmAction, notify } from '@/lib/confirm';
import {
  ACTIVITY_LABELS,
  GOAL_LABELS,
  INTENSITY_LABELS,
  RESTRICTION_LABELS,
  SEX_LABELS,
  TRAINING_LABELS,
} from '@/lib/labels';
import { bmi, bmiLabel, round, tdee } from '@/lib/nutrition';
import { useStore } from '@/store/AppStore';
import { colors, font, space } from '@/theme';

export default function ProfileScreen() {
  const { data, targets, resetAll } = useStore();
  const p = data.profile;
  if (!p || !targets) return <Screen>{null}</Screen>;

  const imc = bmi(p);

  const exportData = async () => {
    try {
      await Share.share({ title: 'Backup Macros', message: JSON.stringify(data) });
    } catch {
      notify('Não foi possível exportar');
    }
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Text style={font.small}>Perfil</Text>
          <Text style={font.h1}>{p.name || 'Você'}</Text>
        </View>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accentDim, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={[font.h2, { color: colors.accent }]}>{(p.name || 'V').charAt(0).toUpperCase()}</Text>
        </View>
      </Row>

      <Card>
        <SectionTitle title="Ficha técnica" right={<Text style={{ color: colors.accent, fontWeight: '700' }} onPress={() => router.push('/profile-form')}>Editar</Text>} />
        <Row>
          <Stat label="Idade" value={p.age} unit="anos" />
          <Stat label="Altura" value={p.heightCm} unit="cm" />
          <Stat label="Peso" value={p.weightKg} unit="kg" />
        </Row>
        <Row>
          <Stat label="IMC" value={imc.toFixed(1)} unit={bmiLabel(imc)} />
          <Stat label="Meta de peso" value={p.targetWeightKg ?? '—'} unit={p.targetWeightKg ? 'kg' : ''} />
        </Row>
        <Divider />
        <Info icon="person" label="Sexo" value={SEX_LABELS[p.sex]} />
        <Info icon="flag" label="Objetivo" value={GOAL_LABELS[p.goal].label} />
        <Info icon="walk" label="Rotina" value={ACTIVITY_LABELS[p.activityLevel].label} />
        <Info
          icon="barbell"
          label="Treino"
          value={`${p.trainingTypes.map((t) => TRAINING_LABELS[t]).join(', ') || '—'} · ${p.trainingDaysPerWeek}x/sem · ${p.trainingMinutes} min · ${INTENSITY_LABELS[p.trainingIntensity]}`}
        />
        <Info icon="restaurant" label="Refeições" value={`${p.mealsPerDay} por dia`} />
        {p.restrictions.length > 0 && (
          <Info icon="shield-checkmark" label="Restrições" value={p.restrictions.map((r) => RESTRICTION_LABELS[r]).join(', ')} />
        )}
      </Card>

      <Card>
        <SectionTitle title="Metas diárias" right={<Text style={font.tiny}>gasto ≈ {round(tdee(p))} kcal</Text>} />
        <Row>
          <Stat label="Calorias" value={targets.kcal} unit="kcal" color={colors.kcal} />
          <Stat label="Proteína" value={targets.protein} unit="g" color={colors.protein} />
        </Row>
        <Row>
          <Stat label="Carboidratos" value={targets.carbs} unit="g" color={colors.carbs} />
          <Stat label="Gorduras" value={targets.fat} unit="g" color={colors.fat} />
        </Row>
        <Row>
          <Stat label="Fibras" value={targets.fiber} unit="g" color={colors.fiber} />
          <Stat label="Água" value={(targets.waterMl / 1000).toFixed(1)} unit="L" color={colors.water} />
        </Row>
        {p.customTargets && Object.values(p.customTargets).some(Boolean) && (
          <Text style={font.tiny}>Algumas metas foram definidas manualmente.</Text>
        )}
      </Card>

      <View style={{ gap: space.sm }}>
        <MenuItem icon="sparkles" color={colors.accent} title="Meu plano e recomendações" subtitle="Baseado na sua ficha, objetivo e treino" onPress={() => router.push('/plan')} />
        <MenuItem icon="notifications" color={colors.warn} title="Notificações" subtitle={data.notifications.enabled ? 'Ativadas' : 'Desativadas'} onPress={() => router.push('/notifications')} />
        <MenuItem icon="create" color={colors.fiber} title="Meus alimentos" subtitle={`${data.customFoods.length} salvos · criar novo`} onPress={() => router.push('/custom-food')} />
        <MenuItem icon="share-outline" color={colors.info} title="Exportar dados (backup)" subtitle="Compartilha um JSON com todo o histórico" onPress={exportData} />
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

function Info({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <Row gap={10} style={{ alignItems: 'flex-start' }}>
      <Ionicons name={icon} size={16} color={colors.muted} style={{ marginTop: 2 }} />
      <Text style={[font.small, { width: 80 }]}>{label}</Text>
      <Text style={[font.small, { color: colors.text, flex: 1 }]}>{value}</Text>
    </Row>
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
