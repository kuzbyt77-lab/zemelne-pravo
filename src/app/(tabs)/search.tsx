import { router } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { search, useLaws } from '../../lib/laws';
import { Empty, Header, Row, useTheme } from '../../lib/ui';

export default function Search() {
  const c = useTheme();
  const [q, setQ] = useState('');
  const query = useDeferredValue(q);
  const laws = useLaws();
  const { hits, total } = useMemo(() => search(query), [query, laws]);
  const short = query.trim().length < 2;
  return (
    <View style={{ flex: 1 }}>
      <TextInput
        value={q} onChangeText={setQ} placeholder="Слово, фраза або номер статті" placeholderTextColor={c.sub}
        accessibilityLabel="Пошук у текстах актів" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing"
        style={{ margin: 16, marginBottom: 4, padding: 12, borderRadius: 10, fontSize: 17, color: c.text, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}
      />
      <FlatList
        data={hits}
        keyExtractor={(h) => h.law.id + h.section}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        ListHeaderComponent={total ? <Header>{total > hits.length ? `Знайдено ${total}, показано перші ${hits.length}` : `Знайдено: ${total}`}</Header> : undefined}
        ListEmptyComponent={<Empty>{short ? 'Шукайте одразу в текстах усіх актів. Пошук працює без інтернету.' : 'Нічого не знайдено. Спробуйте коротше слово або його основу, наприклад «сервітут».'}</Empty>}
        renderItem={({ item }) => (
          <Row card title={item.title} sub={`${item.law.short}\n${item.snippet}`}
            onPress={() => router.push({ pathname: '/law/[id]/[section]', params: { id: item.law.id, section: item.section, q: query.trim() } })} />
        )}
      />
    </View>
  );
}
