import React, { useState } from 'react';
import { Platform, Switch, Text, View } from 'react-native';
import { Button, Card, Chip, Divider, Row, Screen, SectionTitle, Stepper } from '@/components/ui';
import { notify } from '@/lib/confirm';
import { formatTime } from '@/lib/dates';
import { sendTestNotification, WEEKDAY_NAMES } from '@/lib/notifications';
import type { NotificationSettings } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, space } from '@/theme';

function TimeStepper({ hour, minute, onChange }: { hour: number; minute: number; onChange: (h: number, m: number) => void }) {
  const total = hour * 60 + minute;
  return (
    <Stepper
      value={total}
      step={15}
      min={0}
      max={23 * 60 + 45}
      format={(v) => formatTime(Math.floor(v / 60), v % 60)}
      onChange={(v) => onChange(Math.floor(v / 60), v % 60)}
    />
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.cardAlt }} thumbColor="#fff" />;
}

export default function NotificationsScreen() {
  const { data, saveNotifications } = useStore();
  const [s, setS] = useState<NotificationSettings>(data.notifications);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const count = await saveNotifications(s);
      if (s.enabled && count === 0) notify('Permissão necessária', 'Ative as notificações para o app nos Ajustes do iPhone.');
      else notify('Pronto!', s.enabled ? `${count} lembretes agendados.` : 'Notificações desativadas.');
    } catch (e) {
      notify('Erro ao agendar', String(e));
    } finally {
      setSaving(false);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <Screen edges={[]}>
        <Card>
          <Text style={font.h3}>Lembretes indisponíveis na versão web</Text>
          <Text style={font.small}>
            O app instalado pela tela inicial do Safari não consegue agendar lembretes de refeição, água e treino. Eles
            funcionam na versão instalada pelo TestFlight/App Store. Enquanto isso, você pode criar lembretes no app
            Lembretes ou Relógio do iPhone nos horários das suas refeições.
          </Text>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={font.h3}>Ativar notificações</Text>
            <Text style={font.tiny}>Lembretes locais, funcionam mesmo sem internet.</Text>
          </View>
          <Toggle value={s.enabled} onChange={(v) => setS({ ...s, enabled: v })} />
        </Row>
      </Card>

      {s.enabled && (
        <>
          <Card>
            <SectionTitle title="Lembretes de refeição" />
            {s.meals.map((m, i) => (
              <View key={m.id} style={{ gap: space.sm }}>
                {i > 0 && <Divider />}
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={[font.body, { flex: 1 }]}>{m.label}</Text>
                  <Toggle
                    value={m.enabled}
                    onChange={(v) => setS({ ...s, meals: s.meals.map((x) => (x.id === m.id ? { ...x, enabled: v } : x)) })}
                  />
                </Row>
                {m.enabled && (
                  <TimeStepper
                    hour={m.hour}
                    minute={m.minute}
                    onChange={(h, mi) => setS({ ...s, meals: s.meals.map((x) => (x.id === m.id ? { ...x, hour: h, minute: mi } : x)) })}
                  />
                )}
              </View>
            ))}
          </Card>

          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={font.h3}>Beber água 💧</Text>
              <Toggle value={s.water.enabled} onChange={(v) => setS({ ...s, water: { ...s.water, enabled: v } })} />
            </Row>
            {s.water.enabled && (
              <>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={font.small}>A cada</Text>
                  <Stepper value={s.water.everyHours} min={1} max={4} format={(v) => `${v} h`} onChange={(v) => setS({ ...s, water: { ...s.water, everyHours: v } })} />
                </Row>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={font.small}>Das</Text>
                  <Stepper value={s.water.startHour} min={5} max={s.water.endHour} format={(v) => `${v}h`} onChange={(v) => setS({ ...s, water: { ...s.water, startHour: v } })} />
                </Row>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={font.small}>Até</Text>
                  <Stepper value={s.water.endHour} min={s.water.startHour} max={23} format={(v) => `${v}h`} onChange={(v) => setS({ ...s, water: { ...s.water, endHour: v } })} />
                </Row>
              </>
            )}
          </Card>

          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={font.h3}>Lembrete de treino 💪</Text>
              <Toggle value={s.workout.enabled} onChange={(v) => setS({ ...s, workout: { ...s.workout, enabled: v } })} />
            </Row>
            {s.workout.enabled && (
              <>
                <Row gap={6} style={{ flexWrap: 'wrap' }}>
                  {[2, 3, 4, 5, 6, 7, 1].map((wd) => (
                    <Chip
                      key={wd}
                      label={WEEKDAY_NAMES[wd]}
                      selected={s.workout.weekdays.includes(wd)}
                      onPress={() =>
                        setS({
                          ...s,
                          workout: {
                            ...s.workout,
                            weekdays: s.workout.weekdays.includes(wd)
                              ? s.workout.weekdays.filter((x) => x !== wd)
                              : [...s.workout.weekdays, wd],
                          },
                        })
                      }
                    />
                  ))}
                </Row>
                <TimeStepper hour={s.workout.hour} minute={s.workout.minute} onChange={(h, m) => setS({ ...s, workout: { ...s.workout, hour: h, minute: m } })} />
              </>
            )}
          </Card>

          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>Resumo do dia</Text>
                <Text style={font.tiny}>Lembra de conferir suas metas à noite</Text>
              </View>
              <Toggle value={s.dailySummary.enabled} onChange={(v) => setS({ ...s, dailySummary: { ...s.dailySummary, enabled: v } })} />
            </Row>
            {s.dailySummary.enabled && (
              <TimeStepper hour={s.dailySummary.hour} minute={s.dailySummary.minute} onChange={(h, m) => setS({ ...s, dailySummary: { ...s.dailySummary, hour: h, minute: m } })} />
            )}
          </Card>

          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>Análise semanal 📊</Text>
                <Text style={font.tiny}>Aviso para ver o relatório da semana</Text>
              </View>
              <Toggle value={s.weeklyReport.enabled} onChange={(v) => setS({ ...s, weeklyReport: { ...s.weeklyReport, enabled: v } })} />
            </Row>
            {s.weeklyReport.enabled && (
              <>
                <Row gap={6} style={{ flexWrap: 'wrap' }}>
                  {[2, 3, 4, 5, 6, 7, 1].map((wd) => (
                    <Chip key={wd} label={WEEKDAY_NAMES[wd]} selected={s.weeklyReport.weekday === wd} onPress={() => setS({ ...s, weeklyReport: { ...s.weeklyReport, weekday: wd } })} />
                  ))}
                </Row>
                <TimeStepper hour={s.weeklyReport.hour} minute={s.weeklyReport.minute} onChange={(h, m) => setS({ ...s, weeklyReport: { ...s.weeklyReport, hour: h, minute: m } })} />
              </>
            )}
          </Card>
        </>
      )}

      <Button title="Salvar e agendar" icon="checkmark" loading={saving} onPress={save} />
      {s.enabled && (
        <Button
          variant="secondary"
          icon="notifications-outline"
          title="Enviar notificação de teste"
          onPress={() => sendTestNotification().catch((e) => notify('Erro', String(e?.message ?? e)))}
        />
      )}
    </Screen>
  );
}
