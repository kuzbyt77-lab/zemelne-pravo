import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native';

const light = { bg: '#F4F3EE', card: '#FFFFFF', text: '#1D2420', sub: '#626B64', line: '#E0DFD7', accent: '#2C6245', mark: '#F6E3A1', warn: '#A33A1C' };
const dark = { bg: '#121513', card: '#1D211E', text: '#ECEFEA', sub: '#9DA69F', line: '#2E342F', accent: '#82C49E', mark: '#5C4E16', warn: '#F0A184' };
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

// Картка для сітки: значок, назва, підпис унизу
export function Card({ title, sub, icon, tone, onPress }: {
  title: string; sub: string; icon: keyof typeof Ionicons.glyphMap; tone?: 'accent' | 'warn'; onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [s.card, { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={22} color={tone === 'warn' ? c.warn : c.accent} />
      <Text style={{ color: c.text, fontSize: 16, lineHeight: 21, marginTop: 10, marginBottom: 12, flexGrow: 1 }}>{title}</Text>
      <Text style={{ color: tone ? c[tone] : c.sub, fontSize: 13, lineHeight: 18 }}>{sub}</Text>
    </Pressable>
  );
}

export function Grid<T>({ data, render }: { data: T[]; render: (item: T) => ReactNode }) {
  const { width } = useWindowDimensions();
  const cols = Math.max(2, Math.floor(width / 260));
  const rows = Array.from({ length: Math.ceil(data.length / cols) }, (_, i) => data.slice(i * cols, (i + 1) * cols));
  return (
    <View style={{ paddingHorizontal: 16, gap: 10 }}>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          {Array.from({ length: cols }, (_, k) => <View key={k} style={{ flex: 1, minWidth: 0 }}>{k < row.length && render(row[k])}</View>)}
        </View>
      ))}
    </View>
  );
}

export function Row({ title, sub, onPress, icon, onAction, actionIcon, actionLabel, card }: {
  title: string; sub?: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  onAction?: () => void; actionIcon?: keyof typeof Ionicons.glyphMap; actionLabel?: string;
  card?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={[s.row, { backgroundColor: c.card, borderColor: c.line }, card && s.rowCard]}>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.main, pressed && { opacity: 0.55 }]}>
        {icon && <Ionicons name={icon} size={20} color={c.accent} style={{ marginRight: 12 }} />}
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontSize: 16, lineHeight: 21 }}>{title}</Text>
          {!!sub && <Text style={{ color: c.sub, fontSize: 13, lineHeight: 18, marginTop: 3 }}>{sub}</Text>}
        </View>
        {!onAction && <Ionicons name="chevron-forward" size={16} color={c.sub} style={{ marginLeft: 8 }} />}
      </Pressable>
      {onAction && (
        <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onAction} hitSlop={8} style={{ padding: 14 }}>
          <Ionicons name={actionIcon} size={20} color={c.sub} />
        </Pressable>
      )}
    </View>
  );
}

export function Header({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <Text accessibilityRole="header" style={[s.header, { color: c.sub, backgroundColor: c.bg }]}>{children}</Text>;
}

export function Empty({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <Text style={{ color: c.sub, fontSize: 16, lineHeight: 23, textAlign: 'center', padding: 36 }}>{children}</Text>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  rowCard: { borderWidth: 1, borderBottomWidth: 1, borderRadius: 14, marginHorizontal: 16, marginBottom: 10 },
  card: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 14 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 16, minHeight: 48 },
  header: { fontSize: 14, fontWeight: '600', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
});
