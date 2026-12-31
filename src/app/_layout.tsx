import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { StoreProvider } from '../lib/store';
import { runUpdates } from '../lib/updates';
import { useTheme } from '../lib/ui';

export default function Layout() {
  const c = useTheme();
  useEffect(() => {
    runUpdates();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') runUpdates(); });
    return () => sub.remove();
  }, []);
  return (
    <StoreProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.card }, headerTintColor: c.accent,
          headerTitleStyle: { color: c.text }, contentStyle: { backgroundColor: c.bg }, headerBackTitle: 'Назад',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Акти' }} />
      </Stack>
    </StoreProvider>
  );
}
