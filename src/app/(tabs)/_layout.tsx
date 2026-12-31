import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTheme } from '../../lib/ui';

const icon = (name: keyof typeof Ionicons.glyphMap) =>
  ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={color} size={size} />;

export default function TabsLayout() {
  const c = useTheme();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.sub,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
        headerStyle: { backgroundColor: c.card }, headerTitleStyle: { color: c.text },
        sceneStyle: { backgroundColor: c.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Акти', headerTitle: 'Земельне право', tabBarIcon: icon('library-outline') }} />
      <Tabs.Screen name="search" options={{ title: 'Пошук', tabBarIcon: icon('search') }} />
      <Tabs.Screen name="bookmarks" options={{ title: 'Закладки', tabBarIcon: icon('bookmark-outline') }} />
      <Tabs.Screen name="about" options={{ title: 'Про додаток', tabBarIcon: icon('information-circle-outline') }} />
    </Tabs>
  );
}
