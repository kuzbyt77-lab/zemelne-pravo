import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, useColorScheme } from 'react-native';
import { Resume } from '../lib/resume';
import { StoreProvider } from '../lib/store';
import { runUpdates } from '../lib/updates';
import { useTheme } from '../lib/ui';

// Під актом завжди є головний екран, щоб працювала кнопка «Назад»
export const unstable_settings = { anchor: '(tabs)' };

export default function Layout() {
  const c = useTheme();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, primary: c.accent, background: c.bg, card: c.card, text: c.text, border: c.line } };
  useEffect(() => {
    runUpdates();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') runUpdates(); });
    return () => sub.remove();
  }, []);
  return (
    <StoreProvider>
      <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Resume />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.card }, headerTintColor: c.accent,
          headerTitleStyle: { color: c.text }, contentStyle: { backgroundColor: c.bg }, headerBackTitle: 'Назад',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Акти' }} />
      </Stack>
      </ThemeProvider>
    </StoreProvider>
  );
}
