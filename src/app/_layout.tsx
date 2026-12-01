import * as Notifications from 'expo-notifications';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { configureNotificationHandler } from '@/lib/notifications';
import { AppProvider, useStore } from '@/store/AppStore';
import { colors } from '@/theme';

configureNotificationHandler();

function useNotificationDeepLinks() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    });
    return () => sub.remove();
  }, []);
}

function RootNavigator() {
  const { ready, data } = useStore();
  const segments = useSegments();
  useNotificationDeepLinks();

  useEffect(() => {
    if (!ready) return;
    // sem ficha, só é possível ficar no onboarding ou restaurar um backup
    const allowed = segments[0] === 'onboarding' || segments[0] === 'backup';
    if (!data.profile && !allowed) router.replace('/onboarding');
  }, [ready, data.profile, segments]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const modal = {
    presentation: 'modal' as const,
    headerShown: true,
    headerStyle: { backgroundColor: colors.bg },
    headerShadowVisible: false,
    headerTintColor: colors.text,
    headerTitleStyle: { fontWeight: '700' as const },
    contentStyle: { backgroundColor: colors.bg },
  };

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
      <Stack.Screen name="add-food" options={{ ...modal, title: 'Adicionar alimento' }} />
      <Stack.Screen name="food/[id]" options={{ ...modal, presentation: 'card', title: 'Alimento' }} />
      <Stack.Screen name="entry/[id]" options={{ ...modal, title: 'Editar item' }} />
      <Stack.Screen name="custom-food" options={{ ...modal, title: 'Novo alimento' }} />
      <Stack.Screen name="scan" options={{ ...modal, title: 'Código de barras' }} />
      <Stack.Screen name="add-workout" options={{ ...modal, title: 'Registrar treino' }} />
      <Stack.Screen name="profile-form" options={{ ...modal, title: 'Ficha técnica' }} />
      <Stack.Screen name="plan" options={{ ...modal, presentation: 'card', title: 'Meu plano' }} />
      <Stack.Screen name="backup" options={{ ...modal, presentation: 'card', title: 'Backup' }} />
      <Stack.Screen name="notifications" options={{ ...modal, presentation: 'card', title: 'Notificações' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
