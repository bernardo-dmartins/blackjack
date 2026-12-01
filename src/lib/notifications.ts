import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import type { NotificationSettings } from './types';

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  enabled: false,
  meals: [
    { id: 'cafe', label: 'Café da manhã', hour: 7, minute: 30, enabled: true },
    { id: 'almoco', label: 'Almoço', hour: 12, minute: 30, enabled: true },
    { id: 'lanche', label: 'Lanche da tarde', hour: 16, minute: 0, enabled: true },
    { id: 'jantar', label: 'Jantar', hour: 20, minute: 0, enabled: true },
  ],
  water: { enabled: true, everyHours: 2, startHour: 9, endHour: 21 },
  workout: { enabled: false, hour: 18, minute: 0, weekdays: [2, 3, 4, 5, 6] },
  weeklyReport: { enabled: true, weekday: 1, hour: 19, minute: 0 },
  dailySummary: { enabled: true, hour: 21, minute: 30 },
};

export function configureNotificationHandler() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return req.granted;
}

const MEAL_MESSAGES: Record<string, string[]> = {
  cafe: ['Bom dia! Registre seu café da manhã 🍳', 'Comece o dia anotando o café da manhã.'],
  almoco: ['Hora do almoço! Não esqueça de registrar 🍽️', 'Almoçou? Registre para acompanhar seus macros.'],
  lanche: ['Lanche da tarde: que tal uma fonte de proteína? 🥛', 'Registre seu lanche da tarde.'],
  jantar: ['Hora do jantar! Confira quanto falta para sua meta 🌙', 'Registre o jantar e feche o dia.'],
};

const pick = (arr: string[] | undefined, fallback: string) =>
  arr?.length ? arr[Math.floor(Math.random() * arr.length)] : fallback;

/**
 * Reagenda todas as notificações locais conforme as configurações.
 * Notificações locais funcionam no Expo Go (iOS) e em builds nativas.
 */
export async function rescheduleAll(settings: NotificationSettings): Promise<number> {
  if (Platform.OS === 'web') return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.enabled) return 0;
  const granted = await ensurePermission();
  if (!granted) return 0;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('lembretes', {
      name: 'Lembretes',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const channelId = Platform.OS === 'android' ? 'lembretes' : undefined;
  let count = 0;

  const daily = async (title: string, body: string, hour: number, minute: number, data = {}) => {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId },
    });
    count++;
  };

  const weekly = async (title: string, body: string, weekday: number, hour: number, minute: number, data = {}) => {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour,
        minute,
        channelId,
      },
    });
    count++;
  };

  for (const m of settings.meals) {
    if (!m.enabled) continue;
    await daily(m.label, pick(MEAL_MESSAGES[m.id], `Hora de registrar: ${m.label}`), m.hour, m.minute, {
      url: '/add-food',
    });
  }

  if (settings.water.enabled) {
    const { startHour, endHour, everyHours } = settings.water;
    for (let h = startHour; h <= endHour; h += Math.max(1, everyHours)) {
      await daily('Hidratação 💧', 'Beba um copo de água e registre no app.', h, 0, { url: '/' });
    }
  }

  if (settings.workout.enabled) {
    for (const wd of settings.workout.weekdays) {
      await weekly(
        'Hora do treino 💪',
        'Depois do treino, registre no app para calcular o gasto calórico.',
        wd,
        settings.workout.hour,
        settings.workout.minute,
        { url: '/workouts' },
      );
    }
  }

  if (settings.dailySummary.enabled) {
    await daily(
      'Resumo do dia',
      'Confira se você bateu suas metas de macros hoje.',
      settings.dailySummary.hour,
      settings.dailySummary.minute,
      { url: '/' },
    );
  }

  if (settings.weeklyReport.enabled) {
    await weekly(
      'Sua análise semanal está pronta 📊',
      'Veja como foi sua semana: refeições, metas, treinos e gasto calórico.',
      settings.weeklyReport.weekday,
      settings.weeklyReport.hour,
      settings.weeklyReport.minute,
      { url: '/weekly' },
    );
  }

  return count;
}

export async function sendTestNotification() {
  if (Platform.OS === 'web') return;
  const ok = await ensurePermission();
  if (!ok) throw new Error('Permissão de notificações negada');
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Notificações ativas ✅', body: 'Você vai receber seus lembretes por aqui.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3 },
  });
}

/** 1 = domingo ... 7 = sábado (padrão do expo-notifications) */
export const WEEKDAY_NAMES = ['', 'Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
