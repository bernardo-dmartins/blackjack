import { router } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { ProfileForm } from '@/components/ProfileForm';
import { Screen } from '@/components/ui';
import { useStore } from '@/store/AppStore';

export default function ProfileFormScreen() {
  const { data, saveProfile } = useStore();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={[]}>
        <ProfileForm
          initial={data.profile}
          submitLabel="Salvar ficha"
          onSubmit={(p) => {
            saveProfile(p);
            router.back();
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
