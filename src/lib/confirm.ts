import { Alert, Platform } from 'react-native';

/** Confirmação de ação destrutiva (Alert nativo no iOS/Android, confirm() na web) */
export function confirmAction(title: string, message: string, onConfirm: () => void, confirmText = 'Apagar') {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

/** Aviso simples que também funciona na web */
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    globalThis.alert?.(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}
