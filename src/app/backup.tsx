import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Share, Text, TextInput } from 'react-native';
import { Button, Card, Row, Screen, SectionTitle, Stat } from '@/components/ui';
import { confirmAction, notify } from '@/lib/confirm';
import { todayKey } from '@/lib/dates';
import { useStore } from '@/store/AppStore';
import { colors, font, radius } from '@/theme';

const isWeb = Platform.OS === 'web';

async function exportWeb(json: string, fileName: string) {
  const nav = globalThis.navigator as Navigator | undefined;
  const file = typeof File !== 'undefined' ? new File([json], fileName, { type: 'application/json' }) : null;
  // iPhone: abre a folha de compartilhamento (Salvar em Arquivos, AirDrop, e-mail…)
  if (file && nav?.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'Backup Macros' });
      return;
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
    }
  }
  // Computador / navegadores sem compartilhamento de arquivos: baixa o .json
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickFileWeb(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json,text/plain';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      f.text().then(resolve, () => resolve(null));
    };
    input.click();
  });
}

export default function BackupScreen() {
  const { data, exportJson, importData } = useStore();
  const [pasted, setPasted] = useState('');
  const days = new Set(data.entries.map((e) => e.date)).size;

  const doExport = async () => {
    const json = exportJson();
    const fileName = `macros-backup-${todayKey()}.json`;
    try {
      if (isWeb) await exportWeb(json, fileName);
      else await Share.share({ title: 'Backup Macros', message: json });
    } catch {
      notify('Não foi possível exportar');
    }
  };

  const restore = (json: string) => {
    confirmAction(
      'Restaurar backup?',
      'Os dados atuais deste aparelho serão substituídos pelos do backup.',
      () => {
        try {
          importData(json);
          setPasted('');
          notify('Backup restaurado', 'Seus dados foram carregados.');
          router.replace('/');
        } catch (e) {
          notify('Arquivo inválido', (e as Error).message);
        }
      },
      'Restaurar',
    );
  };

  return (
    <Screen edges={[]}>
      <Card>
        <SectionTitle title="Seus dados neste aparelho" />
        <Row>
          <Stat label="Dias registrados" value={days} icon="calendar" color={colors.accent} />
          <Stat label="Itens" value={data.entries.length} icon="restaurant" />
        </Row>
        <Row>
          <Stat label="Treinos" value={data.workouts.length} icon="barbell" color={colors.burn} />
          <Stat label="Meus alimentos" value={data.customFoods.length} icon="create" />
        </Row>
        <Text style={font.small}>
          Tudo fica salvo só neste aparelho. Faça um backup de vez em quando para não perder o histórico — ele também
          serve para levar seus dados para outro celular ou para o app instalado pela App Store/TestFlight.
        </Text>
      </Card>

      <Card>
        <SectionTitle title="Exportar" />
        <Text style={font.small}>
          {isWeb
            ? 'Gera um arquivo .json. No iPhone, escolha "Salvar em Arquivos" (iCloud Drive) ou envie para você mesmo.'
            : 'Compartilha o backup como texto (salve em Notas, Arquivos ou envie para você mesmo).'}
        </Text>
        <Button title="Exportar backup" icon="share-outline" onPress={doExport} />
      </Card>

      <Card>
        <SectionTitle title="Importar" />
        {isWeb && (
          <>
            <Text style={font.small}>Escolha o arquivo .json do backup (por exemplo, no app Arquivos).</Text>
            <Button
              variant="secondary"
              title="Escolher arquivo"
              icon="folder-open-outline"
              onPress={async () => {
                const text = await pickFileWeb();
                if (text) restore(text);
              }}
            />
          </>
        )}
        <Text style={font.small}>{isWeb ? 'Ou cole o conteúdo do backup:' : 'Cole o conteúdo do backup:'}</Text>
        <TextInput
          value={pasted}
          onChangeText={setPasted}
          multiline
          placeholder='{"app":"macros", ...}'
          placeholderTextColor={colors.faint}
          keyboardAppearance="dark"
          autoCorrect={false}
          autoCapitalize="none"
          style={{
            minHeight: 90,
            maxHeight: 180,
            color: colors.text,
            backgroundColor: colors.cardAlt,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 12,
            fontSize: 13,
            textAlignVertical: 'top',
          }}
        />
        <Button title="Restaurar backup colado" icon="refresh" disabled={!pasted.trim()} onPress={() => restore(pasted)} />
      </Card>
    </Screen>
  );
}
