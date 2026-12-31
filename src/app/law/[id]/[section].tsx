import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { Block, loadLaw, sourceUrl, stems, useLaws } from '../../../lib/laws';
import { saveScroll, takeScroll } from '../../../lib/resume';
import { useStore } from '../../../lib/store';
import { Empty, useTheme } from '../../../lib/ui';

function Highlight({ text, words, color }: { text: string; words: string[]; color: string }) {
  if (!words.length) return text;
  const low = text.toLowerCase().replace(/[’ʼ`‘]/g, "'").replace(/\u00a0/g, ' ');
  const out = [];
  let pos = 0;
  while (pos < text.length) {
    let at = -1, len = 0;
    for (const w of words) {
      const i = low.indexOf(w, pos);
      if (i >= 0 && (at < 0 || i < at)) { at = i; len = w.length; }
    }
    if (at < 0) break;
    out.push(text.slice(pos, at), <Text key={at} style={{ backgroundColor: color }}>{text.slice(at, at + len)}</Text>);
    pos = at + len;
  }
  out.push(text.slice(pos));
  return <>{out}</>;
}

export default function SectionScreen() {
  const { id, section, q } = useLocalSearchParams<{ id: string; section: string; q?: string }>();
  const c = useTheme();
  const { fontSize, isMarked, toggleMark, visit } = useStore();
  const laws = useLaws();
  const law = useMemo(() => loadLaw(id), [id, laws]);
  const i = law ? law.body.findIndex((s) => s.id === section) : -1;
  const sec = law?.body[i];
  const words = useMemo(() => stems(q ?? ''), [q]);
  const path = `/law/${id}/${section}`;
  const list = useRef<FlatList<Block>>(null);
  // Місце, на якому зупинилися минулого разу
  const [start] = useState(() => ({ path, y: takeScroll(path) }));
  const startY = start.path === path ? start.y : 0;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mark = { law: id, section, title: sec?.title ?? '' };

  useEffect(() => { if (sec) visit(mark); }, [id, section]);

  if (!law || !sec) return <Empty>Цього фрагмента немає в поточній редакції. Відкрийте акт зі списку.</Empty>;

  const share = () => {
    const text = `${sec.title}\n\n${sec.blocks.map((b) => b.x).join('\n')}\n\n${law.title}, № ${law.num} від ${law.date}, редакція від ${law.edition}\n${sourceUrl(law)}`;
    Share.share({ message: text }).catch(() => {});
  };
  const go = (n: number) => router.replace({ pathname: '/law/[id]/[section]', params: { id, section: law.body[n].id } });
  const nav = (n: number, label: string, icon: 'chevron-back' | 'chevron-forward') => {
    const on = !!law.body[n];
    return (
      <Pressable accessibilityRole="button" disabled={!on} onPress={() => go(n)}
        style={{ flex: 1, minHeight: 48, flexDirection: icon === 'chevron-back' ? 'row' : 'row-reverse', alignItems: 'center', gap: 6, opacity: on ? 1 : 0.3 }}>
        <Ionicons name={icon} size={20} color={c.accent} />
        <Text style={{ color: c.accent, fontSize: 16 }}>{label}</Text>
      </Pressable>
    );
  };
  const renderBlock = ({ item: b }: { item: Block }) => {
    const text = <Highlight text={b.x} words={words} color={c.mark} />;
    if (b.t === 'table')
      return (
        <ScrollView horizontal style={{ marginBottom: 14 }}>
          <View style={{ borderWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
            {b.x.split('\n').map((r, k) => (
              <View key={k} style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.line }}>
                {r.split('\t').map((cell, m) => (
                  <Text key={m} selectable style={{ width: 170, padding: 8, color: c.text, fontSize: fontSize - 3 }}>{cell}</Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      );
    return (
      <Text selectable
        style={{
          color: b.t === 'note' ? c.sub : c.text,
          fontSize: b.t === 'note' ? fontSize - 3 : fontSize,
          lineHeight: (b.t === 'note' ? fontSize - 3 : fontSize) * 1.5,
          fontWeight: b.t === 'h' ? '600' : '400', marginBottom: 12,
        }}>
        {text}
      </Text>
    );
  };
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: law.short,
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <Pressable accessibilityRole="button" accessibilityLabel={isMarked(mark) ? 'Прибрати закладку' : 'Додати закладку'} onPress={() => toggleMark(mark)} style={{ padding: 9 }}>
                <Ionicons name={isMarked(mark) ? 'bookmark' : 'bookmark-outline'} size={22} color={c.accent} />
              </Pressable>
              {(Platform.OS !== 'web' || 'share' in navigator) && (
                <Pressable accessibilityRole="button" accessibilityLabel="Поділитися" onPress={share} style={{ padding: 9 }}>
                  <Ionicons name="share-outline" size={22} color={c.accent} />
                </Pressable>
              )}
            </View>
          ),
        }}
      />
      <FlatList
        key={section}
        ref={list}
        data={sec.blocks}
        initialNumToRender={startY ? sec.blocks.length : 15}
        onContentSizeChange={(_, h) => {
          if (startY && h > startY) { list.current?.scrollToOffset({ offset: startY, animated: false }); start.y = 0; }
        }}
        scrollEventThrottle={100}
        onScroll={(e) => {
          const { y } = e.nativeEvent.contentOffset;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => saveScroll(path, y), 250);
        }}
        keyExtractor={(_, k) => String(k)}
        renderItem={renderBlock}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            {!!sec.parent && <Text style={{ color: c.sub, fontSize: 14, lineHeight: 19, marginBottom: 6 }}>{sec.parent}</Text>}
            <Text accessibilityRole="header" selectable style={{ color: c.text, fontSize: fontSize + 4, lineHeight: (fontSize + 4) * 1.3, fontWeight: '700' }}>{sec.title}</Text>
          </View>
        }
        contentContainerStyle={{ padding: 16, paddingBottom: 24, width: '100%', maxWidth: 760, alignSelf: 'center' }}
      />
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingBottom: Platform.OS === 'ios' ? 20 : 0, backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.line }}>
        {nav(i - 1, 'Попередня', 'chevron-back')}
        {nav(i + 1, 'Наступна', 'chevron-forward')}
      </View>
    </View>
  );
}
