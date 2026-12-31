import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

const light = { bg: '#F4F3EE', card: '#FFFFFF', text: '#1D2420', sub: '#626B64', line: '#E0DFD7', accent: '#2C6245', mark: '#F6E3A1', warn: '#A33A1C' };
const dark = { bg: '#121513', card: '#1D211E', text: '#ECEFEA', sub: '#9DA69F', line: '#2E342F', accent: '#82C49E', mark: '#5C4E16', warn: '#F0A184' };
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

export function Row({ title, sub, onPress, icon, onAction, actionIcon, actionLabel }: {
  title: string; sub?: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  onAction?: () => void; actionIcon?: keyof typeof Ionicons.glyphMap; actionLabel?: string;
}) {
  const c = useTheme();
  return (
    <View style={[s.row, { backgroundColor: c.card, borderBottomColor: c.line }]}>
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
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 16, minHeight: 48 },
  header: { fontSize: 14, fontWeight: '600', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
});
