import { router } from 'expo-router';
import { FlatList } from 'react-native';
import { getMeta } from '../../lib/laws';
import { useStore } from '../../lib/store';
import { Empty, Row } from '../../lib/ui';

export default function Bookmarks() {
  const { marks, toggleMark } = useStore();
  return (
    <FlatList
      contentContainerStyle={{ paddingTop: 16 }}
      data={marks.filter((m) => getMeta(m.law))}
      keyExtractor={(m) => m.law + m.section}
      ListEmptyComponent={<Empty>Тут будуть збережені статті. Відкрийте статтю й натисніть значок закладки вгорі.</Empty>}
      renderItem={({ item }) => (
        <Row card title={item.title} sub={getMeta(item.law)!.short} onPress={() => router.push(`/law/${item.law}/${item.section}`)}
          actionIcon="trash-outline" actionLabel="Видалити закладку" onAction={() => toggleMark(item)} />
      )}
    />
  );
}
