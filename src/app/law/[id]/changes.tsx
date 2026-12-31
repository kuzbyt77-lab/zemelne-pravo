import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Change, getBody, getChanges, getMeta, Part, sourceUrl, useLaws, versionOf } from '../../../lib/laws';
import { useStore } from '../../../lib/store';
import { Empty, Row, useTheme } from '../../../lib/ui';

const KIND = { new: 'Нове', gone: 'Вилучено', edit: 'Змінено' };

export default function ChangesScreen() {
  const { id, new: fresh } = useLocalSearchParams<{ id: string; new?: string }>();
  const c = useTheme();
  const { fontSize, markSeen } = useStore();
  useLaws();
  const law = getMeta(id);
  useEffect(() => { if (law) markSeen(id, versionOf(law)); }, [id, law]);
  const editions = getChanges(id);
  // Статті з давнішого порівняння вже може не бути в чинній редакції
  const ids = new Set(getBody(id).map((s) => s.id));
  const exists = (s: Change) => !!s.id && ids.has(s.id);
  if (!law) return <Empty>Акт не знайдено.</Empty>;

  const small = { color: c.sub, fontSize: 14, lineHeight: 20 };
  // Додане підкреслене, вилучене закреслене: зрозуміло й без кольору
  const mark = {
    '=': undefined,
    '+': { backgroundColor: c.ins, textDecorationLine: 'underline' },
    '-': { backgroundColor: c.del, textDecorationLine: 'line-through' },
  } as const;
  const paragraph = (parts: Part[], k: number) => (
    <Text key={k} selectable style={{ color: c.text, fontSize, lineHeight: fontSize * 1.5, marginTop: 10 }}>
      {parts.map(([op, text], n) => <Text key={n} style={mark[op]}>{text}</Text>)}
    </Text>
  );
  const section = (s: Change, k: number) => (
    <View key={k} style={{ marginTop: 14, padding: 14, borderWidth: 1, borderRadius: 14, borderColor: c.line, backgroundColor: c.card }}>
      <Pressable accessibilityRole="button" disabled={!exists(s)} onPress={() => router.push(`/law/${id}/${s.id}`)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: s.kind === 'gone' ? c.warn : c.accent, fontSize: 13, lineHeight: 18 }}>{KIND[s.kind]}</Text>
          <Text style={{ color: c.text, fontSize: 16, lineHeight: 22, fontWeight: '600' }}>{s.title}</Text>
        </View>
        {exists(s) && <Ionicons name="chevron-forward" size={18} color={c.sub} />}
      </Pressable>
      {s.parts.map(paragraph)}
      {s.cut && <Text style={{ ...small, marginTop: 10 }}>Змін забагато, щоб показати тут усі. Решту дивіться в повному тексті.</Text>}
    </View>
  );
  return (
    <>
      <Stack.Screen options={{ title: 'Що змінилося' }} />
      <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 32, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <Text accessibilityRole="header" style={{ color: c.text, fontSize: 20, lineHeight: 26, fontWeight: '600', paddingHorizontal: 16, marginBottom: 12 }}>{law.short}</Text>
        <Row icon="document-text-outline" title="Відкрити повний текст" onPress={() => router.push(`/law/${id}`)} />
        {!!fresh && fresh !== law.edition && <Text style={{ color: c.warn, fontSize: 15, lineHeight: 21, padding: 16 }}>Нова редакція від {fresh} ще завантажується. Зачекайте трохи, не закриваючи додаток.</Text>}
        {!editions.length && <Empty>Для цієї редакції порівняння немає.</Empty>}
        {editions.map((e) => (
          <View key={e.to} style={{ paddingHorizontal: 16, marginTop: 18 }}>
            <Text style={{ color: c.text, fontSize: 16, lineHeight: 22 }}>Редакція від {e.to}</Text>
            <Text style={small}>Порівняно з редакцією від {e.from}</Text>
            {e.laws.map((l) => (
              <Text key={l.nreg} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(sourceUrl(l))}
                style={{ color: c.accent, fontSize: 14, lineHeight: 20, marginTop: 8 }}>№ {l.num} «{l.title}»</Text>
            ))}
            {e.sections.length > 0
              ? <Text style={{ ...small, marginTop: 8 }}><Text style={mark['+']}>Додано</Text>   <Text style={mark['-']}>Вилучено</Text></Text>
              : <Text style={{ ...small, marginTop: 8 }}>Текст статей не змінився, оновлено лише службові примітки.</Text>}
            {e.sections.map(section)}
          </View>
        ))}
      </ScrollView>
    </>
  );
}
