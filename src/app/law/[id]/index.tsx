import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { getChanges, isActive, isFresh, loadLaw, norm, sourceUrl, stems, useLaws, versionOf } from '../../../lib/laws';
import { useStore } from '../../../lib/store';
import { Empty, Row, useTheme } from '../../../lib/ui';

// Заголовок розділу й глави. Назва розділу не повторюється над кожною його главою.
function Chapter({ now, before }: { now: string; before?: string }) {
  const c = useTheme();
  const [part, ...rest] = now.split(' / ');
  const chapter = rest.join(' / ');
  const samePart = !!chapter && before?.split(' / ')[0] === part;
  return (
    <View accessibilityRole="header" style={{ marginTop: 20, paddingVertical: 14, paddingLeft: 12, paddingRight: 16, gap: 4, backgroundColor: c.ins, borderLeftWidth: 4, borderLeftColor: c.accent }}>
      {!samePart && <Text style={{ color: chapter ? c.accent : c.text, fontSize: chapter ? 14 : 18, lineHeight: chapter ? 19 : 24, fontWeight: '500' }}>{part}</Text>}
      {!!chapter && <Text style={{ color: c.text, fontSize: 18, lineHeight: 24, fontWeight: '500' }}>{chapter}</Text>}
    </View>
  );
}

export default function LawScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const laws = useLaws();
  const law = useMemo(() => loadLaw(id), [id, laws]);
  const { seen, markSeen } = useStore();
  const compared = getChanges(id).length > 0;
  // Без порівняння про зміну каже лише ця сторінка
  useEffect(() => { if (law && !compared) markSeen(id, versionOf(law)); }, [id, law, compared]);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const words = stems(q);
    return (law?.body ?? []).filter((s) => {
      if (!words.length) return true;
      const t = norm(s.title + ' ' + s.blocks.map((b) => b.x).join(' '));
      return words.every((w) => t.includes(w));
    });
  }, [law, q]);
  if (!law) return <Empty>Акт не знайдено.</Empty>;
  return (
    <>
      <Stack.Screen options={{ title: law.short }} />
      <FlatList
        data={list}
        keyExtractor={(s) => s.id}
        initialNumToRender={20}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <View style={{ padding: 16, gap: 6 }}>
              <Text selectable style={{ color: c.text, fontSize: 20, lineHeight: 26, fontWeight: '600' }}>{law.title}</Text>
              <Text style={{ color: c.sub, fontSize: 14, lineHeight: 20 }}>№ {law.num} від {law.date}{'\n'}Редакція від {law.edition}. {law.status}</Text>
              {!isActive(law) && <Text style={{ color: c.warn, fontSize: 15, lineHeight: 21 }}>Цей акт більше не є чинним. Перевірте на офіційному сайті, чим його замінено.</Text>}
              {!!law.newer && <Text style={{ color: c.warn, fontSize: 15, lineHeight: 21 }}>На офіційному сайті є нова редакція від {law.newer}. У додатку поки що попередній текст.</Text>}
            </View>
            {compared && <Row icon="git-compare-outline" dot={isFresh(law) && seen[id] !== versionOf(law)} title={`Що змінилося в редакції від ${law.edition}`} onPress={() => router.push(`/law/${id}/changes`)} />}
            <Row icon="open-outline" title="Звірити з офіційним сайтом" onPress={() => WebBrowser.openBrowserAsync(sourceUrl(law))} />
            <TextInput value={q} onChangeText={setQ} placeholder="Пошук у цьому акті" placeholderTextColor={c.sub} accessibilityLabel="Пошук у цьому акті"
              autoCorrect={false} clearButtonMode="while-editing"
              style={{ margin: 16, marginBottom: 4, padding: 12, borderRadius: 10, fontSize: 16, color: c.text, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }} />
          </View>
        }
        ListEmptyComponent={<Empty>У цьому акті нічого не знайдено.</Empty>}
        renderItem={({ item, index }) => (
          <>
            {!!item.parent && item.parent !== list[index - 1]?.parent && <Chapter now={item.parent} before={list[index - 1]?.parent} />}
            <Row title={item.title} onPress={() => router.push({ pathname: '/law/[id]/[section]', params: { id, section: item.id, q: q.trim() } })} />
          </>
        )}
        contentContainerStyle={{ paddingBottom: 32 }}
      />
    </>
  );
}
