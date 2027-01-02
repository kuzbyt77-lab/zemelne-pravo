import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import type { Part } from './laws';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

const light = { bg: '#F4F3EE', card: '#FFFFFF', text: '#1D2420', sub: '#626B64', line: '#E0DFD7', accent: '#2C6245', mark: '#F6E3A1', warn: '#A33A1C', dot: '#D92D20', ins: '#D3EBD9', del: '#F8DAD2' };
const dark = { bg: '#121513', card: '#1D211E', text: '#ECEFEA', sub: '#9DA69F', line: '#2E342F', accent: '#82C49E', mark: '#5C4E16', warn: '#F0A184', dot: '#FF4D42', ins: '#1F4A31', del: '#5A2A20' };
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

// Червона крапка: є непереглянуті зміни
function Dot() {
  const c = useTheme();
  return <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c.dot }} />;
}

// Картка для сітки: усі однакової висоти, довга назва скорочується
export function Card({ title, sub, icon, tone, dot, onPress }: {
  title: string; sub: string; icon: keyof typeof Ionicons.glyphMap; tone?: 'accent' | 'warn'; dot?: boolean; onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${sub}${dot ? ', є нові зміни' : ''}`} onPress={onPress}
      style={({ pressed }) => [s.card, { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <Ionicons name={icon} size={22} color={tone === 'warn' ? c.warn : c.accent} />
        {dot && <Dot />}
        <Text numberOfLines={1} style={{ flex: 1, textAlign: 'right', color: tone ? c[tone] : c.sub, fontSize: 13, lineHeight: 18 }}>{sub}</Text>
      </View>
      <Text numberOfLines={5} style={{ color: c.text, fontSize: 15, lineHeight: 20 }}>{title}</Text>
    </Pressable>
  );
}

// Текст зі змінами. Додане підкреслене, вилучене закреслене: зрозуміло й без кольору
export function Marked({ parts }: { parts: Part[] }) {
  const c = useTheme();
  const mark = {
    '=': undefined,
    '+': { backgroundColor: c.ins, textDecorationLine: 'underline' },
    '-': { backgroundColor: c.del, textDecorationLine: 'line-through' },
  } as const;
  return <>{parts.map(([op, text], n) => <Text key={n} style={mark[op]}>{text}</Text>)}</>;
}

// Завжди дві картки в рядку
export function Grid<T>({ data, render }: { data: T[]; render: (item: T) => ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 11 }}>
      {data.map((item, i) => <View key={i} style={{ width: '50%', padding: 5 }}>{render(item)}</View>)}
    </View>
  );
}

export function Row({ title, sub, onPress, icon, onAction, actionIcon, actionLabel, card, dot }: {
  title: string; sub?: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  onAction?: () => void; actionIcon?: keyof typeof Ionicons.glyphMap; actionLabel?: string;
  card?: boolean; dot?: boolean;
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
        {dot && <Dot />}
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
  card: { height: 164, borderWidth: 1, borderRadius: 14, padding: 14 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 16, minHeight: 48 },
  header: { fontSize: 14, fontWeight: '600', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
});
