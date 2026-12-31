import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { getChanges, isActive, loadLaw, norm, sourceUrl, stems, useLaws } from '../../../lib/laws';
import { Empty, Header, Row, useTheme } from '../../../lib/ui';

export default function LawScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const laws = useLaws();
  const law = useMemo(() => loadLaw(id), [id, laws]);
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
            {getChanges(id).length > 0 && <Row icon="git-compare-outline" title={`Що змінилося в редакції від ${law.edition}`} onPress={() => router.push(`/law/${id}/changes`)} />}
            <Row icon="open-outline" title="Звірити з офіційним сайтом" onPress={() => WebBrowser.openBrowserAsync(sourceUrl(law))} />
            <TextInput value={q} onChangeText={setQ} placeholder="Пошук у цьому акті" placeholderTextColor={c.sub} accessibilityLabel="Пошук у цьому акті"
              autoCorrect={false} clearButtonMode="while-editing"
              style={{ margin: 16, marginBottom: 4, padding: 12, borderRadius: 10, fontSize: 16, color: c.text, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }} />
          </View>
        }
        ListEmptyComponent={<Empty>У цьому акті нічого не знайдено.</Empty>}
        renderItem={({ item, index }) => (
          <>
            {!!item.parent && item.parent !== list[index - 1]?.parent && <Header>{item.parent}</Header>}
            <Row title={item.title} onPress={() => router.push({ pathname: '/law/[id]/[section]', params: { id, section: item.id, q: q.trim() } })} />
          </>
        )}
        contentContainerStyle={{ paddingBottom: 32 }}
      />
    </>
  );
}
