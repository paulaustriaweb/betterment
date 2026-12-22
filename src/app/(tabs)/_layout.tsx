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
          // Icon 28 + label 16 + the tab's own padding 10, with room to spare.
          height: 62 + insets.bottom,
        },
        // No padding on tabBarItemStyle: it comes on top of the tab's own, and the label is
        // what gives way — its bottom half was cut off on phones. flexShrink guards that.
        tabBarLabelStyle: { fontSize: 11.5, lineHeight: 16, fontWeight: '600', flexShrink: 0 },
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
