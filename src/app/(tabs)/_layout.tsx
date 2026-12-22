import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoalsIcon, MoneyIcon, TodayIcon, TrendsIcon } from '@/components/icons';
import { colors } from '@/lib/colors';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.rose,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          elevation: 0,
          // The default is too short for a label at a readable size.
          height: 58 + insets.bottom,
        },
        tabBarItemStyle: { paddingVertical: 5 },
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.ground },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: ({ color }) => <TodayIcon color={color as string} /> }} />
      <Tabs.Screen name="trends" options={{ title: 'Trends', tabBarIcon: ({ color }) => <TrendsIcon color={color as string} /> }} />
      <Tabs.Screen name="money" options={{ title: 'Money', tabBarIcon: ({ color }) => <MoneyIcon color={color as string} /> }} />
      <Tabs.Screen name="goals" options={{ title: 'Goals', tabBarIcon: ({ color }) => <GoalsIcon color={color as string} /> }} />
    </Tabs>
  );
}
