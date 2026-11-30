import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button, Field, Row } from '@/components/ui';
import { cacheFood, getFoodByBarcode } from '@/lib/foodApi';
import type { MealType } from '@/lib/types';
import { useStore } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';

export default function ScanScreen() {
  const params = useLocalSearchParams<{ meal?: MealType; date?: string }>();
  const { data } = useStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState('');
  const busy = useRef(false);

  const lookup = async (code: string) => {
    if (busy.current) return;
    busy.current = true;
    setStatus('loading');
    setMessage(`Buscando ${code}…`);
    try {
      const local = data.customFoods.find((f) => f.barcode === code);
      const food = local ?? (await getFoodByBarcode(code));
      if (food) {
        cacheFood(food);
        router.replace({ pathname: '/food/[id]', params: { id: food.id, meal: params.meal, date: params.date } });
        return;
      }
      router.replace({ pathname: '/custom-food', params: { barcode: code, meal: params.meal, date: params.date } });
    } catch {
      setStatus('error');
      setMessage('Falha na conexão. Tente novamente.');
      setTimeout(() => {
        busy.current = false;
      }, 1500);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: space.lg, gap: space.lg }}>
      {!permission ? (
        <ActivityIndicator color={colors.accent} />
      ) : !permission.granted ? (
        <View style={{ gap: space.md, alignItems: 'center', paddingVertical: 32 }}>
          <Ionicons name="camera-outline" size={44} color={colors.muted} />
          <Text style={[font.body, { textAlign: 'center' }]}>
            Permita o acesso à câmera para ler o código de barras das embalagens.
          </Text>
          <Button title="Permitir câmera" icon="camera" onPress={requestPermission} />
        </View>
      ) : (
        <View style={styles.cameraWrap}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={status === 'loading' ? undefined : ({ data: code }) => lookup(code)}
          />
          <View style={styles.frame} pointerEvents="none" />
        </View>
      )}

      {status !== 'idle' && (
        <Row gap={8} style={{ justifyContent: 'center' }}>
          {status === 'loading' && <ActivityIndicator color={colors.accent} />}
          <Text style={[font.small, status === 'error' && { color: colors.warn }]}>{message}</Text>
        </Row>
      )}

      <Row style={{ alignItems: 'flex-end' }}>
        <Field label="Ou digite o código" keyboardType="number-pad" placeholder="7891234567890" value={manual} onChangeText={setManual} />
        <Button
          title="Buscar"
          disabled={manual.length < 8}
          onPress={() => {
            busy.current = false;
            lookup(manual.trim());
          }}
        />
      </Row>
      <Text style={font.tiny}>Produtos consultados no Open Food Facts. Se não encontrado, você pode cadastrá-lo.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraWrap: {
    height: 320,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: '78%',
    height: 140,
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: radius.md,
  },
});
