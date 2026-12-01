import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { ProfileForm } from '@/components/ProfileForm';
import { Button, Screen } from '@/components/ui';
import { parseTime } from '@/lib/dates';
import { useStore } from '@/store/AppStore';
import { colors, font } from '@/theme';

export default function Onboarding() {
  const { data, saveProfile, saveNotifications } = useStore();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ gap: 8, paddingTop: 8 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              backgroundColor: colors.accentDim,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="nutrition" size={30} color={colors.accent} />
          </View>
          <Text style={font.h1}>Bem-vindo(a) ao Macros</Text>
          <Text style={font.small}>
            Preencha sua ficha técnica. Com ela o app calcula suas metas de calorias e macros e faz recomendações para seu
            objetivo e treino. Você pode editar tudo depois.
          </Text>
          <Button
            small
            variant="secondary"
            icon="cloud-download-outline"
            title="Já tenho um backup — restaurar"
            onPress={() => router.push('/backup')}
            style={{ alignSelf: 'flex-start', marginTop: 4 }}
          />
        </View>
        <ProfileForm
          initial={data.profile}
          submitLabel="Começar"
          onSubmit={(p) => {
            saveProfile(p);
            // ajusta o lembrete do café conforme o horário em que acorda
            const wake = parseTime(p.wakeTime);
            const cafeMin = wake.hour * 60 + wake.minute + 30;
            const meals = data.notifications.meals.map((m) =>
              m.id === 'cafe' ? { ...m, hour: Math.floor(cafeMin / 60) % 24, minute: cafeMin % 60 } : m,
            );
            saveNotifications({ ...data.notifications, meals }).catch(() => {});
            router.replace('/');
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
