# Macros — acompanhamento de alimentação

App mobile (iOS e Android) para monitorar os macros das refeições, treinos e gasto calórico, com
análise semanal, lembretes e recomendações personalizadas a partir da sua ficha técnica.

Feito com **Expo (React Native) + TypeScript + Expo Router**. Todos os dados ficam salvos no próprio
celular (AsyncStorage); não há servidor nem login.

## Funcionalidades

- **Diário do dia**: anel de calorias restantes, barras de proteína / carboidrato / gordura / fibra,
  água, refeições (café, lanches, almoço, jantar, ceia) e navegação por dia (histórico completo).
- **Busca de alimentos**
  - **Tabela TACO completa** (591 alimentos, NEPA/UNICAMP) com medidas caseiras da POF/IBGE
    (fatia, concha, colher…), mais itens prontos do dia a dia. Funciona offline.
  - **Open Food Facts** (sem chave) para produtos e marcas, priorizando os vendidos no Brasil
    (busca nova "search-a-licious", com a busca antiga como reserva), com foto e marca do produto.
  - **Leitor de código de barras** pela câmera (ou digitando o EAN).
  - Alimentos personalizados (copie a tabela nutricional do rótulo), favoritos e recentes.
  - Porções rápidas (½, 1, 2 porções, 50 g, 100 g…), editar/duplicar/remover itens e copiar refeição do dia anterior.
- **Treinos**: registro por modalidade, duração e intensidade com gasto estimado por MET × peso
  (ou valor do seu relógio), histórico e registro de peso corporal.
- **Análise semanal**: pontuação da semana, calorias por dia vs meta vs gasto, balanço energético e
  variação de peso estimada, médias de macros, água, distribuição de calorias, quantas refeições
  fez, refeições mais frequentes, alimentos mais consumidos, treinos realizados vs planejados e insights.
- **Ficha técnica**: sexo, idade, altura, peso, peso desejado, % de gordura, rotina, objetivo
  (perder gordura, manter, ganhar massa, recomposição), modalidades de treino, frequência, duração,
  intensidade, nº de refeições, restrições (vegetariano, vegano, sem lactose, sem glúten) e metas manuais.
- **Recomendações**
  - Metas calculadas por Mifflin-St Jeor (ou Katch-McArdle com % de gordura) + fator de atividade + treinos.
  - Dicas do dia: proteína faltante com sugestões de alimentos e quantidades (respeitando restrições),
    pós-treino, excesso/falta de calorias, fibras, gordura e hidratação.
  - "Meu plano": como as metas foram calculadas, distribuição por refeição, orientações por objetivo,
    por tipo de treino, hidratação, restrições e boas fontes de proteína.
- **Notificações locais**: lembretes de refeições, água, treino (dias da semana), resumo do dia e
  aviso da análise semanal. Tocar na notificação abre a tela certa.
- Backup: exportar e restaurar todo o histórico (arquivo JSON) e apagar todos os dados.

## Usar no iPhone pela tela inicial (grátis)

A versão web é publicada automaticamente no GitHub Pages pelo workflow
`.github/workflows/deploy-web.yml` a cada push na branch `master`:

**https://bernardo-dmartins.github.io/blackjack/**

1. Abra o link no **Safari** do iPhone.
2. Toque em **Compartilhar** → **Adicionar à Tela de Início**.
3. Abra sempre pelo ícone **Macros** da tela inicial (ele guarda os dados separado do Safari).

Funciona offline depois do primeiro acesso (a busca online precisa de internet). Os dados ficam
salvos no iPhone; use **Perfil → Backup dos dados** de vez em quando para exportar um arquivo
de segurança (dá para restaurar pela mesma tela, ou em "Já tenho um backup" na primeira abertura).

Limitações da versão web: os lembretes (notificações) só funcionam no app instalado pelo
TestFlight/App Store, e remover o ícone da tela inicial apaga os dados.

**Configuração inicial (uma vez):** no GitHub, em *Settings → Pages → Build and deployment →
Source*, escolha **GitHub Actions**. Para gerar a versão web localmente:
`EXPO_BASE_URL=/blackjack npm run build:web` (saída em `dist/`).

## Rodar em modo de desenvolvimento (Expo Go)

1. Instale o **Expo Go** pela App Store no iPhone.
2. No computador (Windows, Mac ou Linux), com [Node.js](https://nodejs.org) 20+ instalado:

   ```bash
   npm install
   npx expo start
   ```

3. Aponte a câmera do iPhone para o QR code que aparece no terminal e abra no Expo Go.
   O celular e o computador precisam estar na mesma rede Wi-Fi (ou use `npx expo start --tunnel`).

> A busca online, o leitor de código de barras e as notificações locais funcionam no Expo Go.

### Instalar como app de verdade (ícone na tela inicial)

Use o EAS Build (compila na nuvem, não precisa de Mac):

```bash
npm install -g eas-cli
eas login
eas build --platform ios --profile preview   # requer conta Apple Developer
```

Depois é possível distribuir via TestFlight com `eas submit --platform ios`.

## Estrutura

```
src/
  app/                 telas (Expo Router)
    (tabs)/            Hoje, Semana, Treinos, Perfil
    add-food.tsx       busca de alimentos
    food/[id].tsx      quantidade e adição ao diário
    entry/[id].tsx     editar item do diário
    scan.tsx           leitor de código de barras
    custom-food.tsx    criar alimento
    add-workout.tsx    registrar treino
    profile-form.tsx   ficha técnica
    plan.tsx           plano e recomendações
    backup.tsx         exportar / restaurar dados
    notifications.tsx  configurações de lembretes
  components/          UI, gráficos, formulário da ficha
  lib/                 cálculos nutricionais, API, base local, análise semanal, recomendações, notificações
  store/AppStore.tsx   estado global + persistência
public/icons/          ícones da versão web
scripts/build-pwa.mjs  transforma o export web em app instalável (manifest, service worker)
```

## Scripts

```bash
npm start            # inicia o servidor do Expo
npm run typecheck    # checagem de tipos
npm run web          # abre no navegador (útil para testar a interface)
npm run build:web    # gera a versão web instalável (PWA) em dist/
npm run lint         # ESLint
```

## Aviso

Os cálculos e recomendações são estimativas baseadas em fórmulas da literatura e não substituem o
acompanhamento de um nutricionista ou médico. Os dados de produtos vêm do Open Food Facts
(licença ODbL) e são colaborativos — confira com o rótulo. Alimentos genéricos: TACO 4ª ed.
(NEPA/UNICAMP, 2011); medidas caseiras: POF 2008-2009 (IBGE), via mapeamento do projeto taco-br-mcp
(`src/data/taco.json`, gerado por `scripts/build-taco.mjs`).
