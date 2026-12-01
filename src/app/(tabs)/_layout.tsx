import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { colors } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function TabIcon({ name, active, color, focused, size }: { name: IconName; active: IconName; color: ColorValue; focused: boolean; size: number }) {
  return <Ionicons name={focused ? active : name} color={color as string} size={size} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: '#101017', borderTopWidth: 0, elevation: 0 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoje', tabBarIcon: (p) => <TabIcon name="today-outline" active="today" {...p} /> }} />
      <Tabs.Screen name="weekly" options={{ title: 'Semana', tabBarIcon: (p) => <TabIcon name="stats-chart-outline" active="stats-chart" {...p} /> }} />
      <Tabs.Screen name="workouts" options={{ title: 'Treinos', tabBarIcon: (p) => <TabIcon name="barbell-outline" active="barbell" {...p} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: (p) => <TabIcon name="person-outline" active="person" {...p} /> }} />
    </Tabs>
  );
}
