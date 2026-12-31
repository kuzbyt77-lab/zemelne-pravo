import { router } from 'expo-router';
import { SectionList } from 'react-native';
import { categories, getMeta, isActive, LawMeta, useLaws } from '../../lib/laws';
import { useStore } from '../../lib/store';
import { Header, Row } from '../../lib/ui';

const MONTH = 30 * 24 * 3600 * 1000;
const state = (l: LawMeta) =>
  !isActive(l) ? l.status : l.newer ? `Є нова редакція від ${l.newer}` : `Редакція від ${l.edition}`;

export default function Home() {
  const { recent } = useStore();
  const laws = useLaws();
  const sections = categories.map((title) => ({ title, data: laws.filter((l) => l.cat === title) }));
  const fresh = laws.filter((l) => l.updatedAt && Date.now() - l.updatedAt < MONTH).sort((a, b) => b.updatedAt! - a.updatedAt!);
  const last = recent.filter((r) => getMeta(r.law)).slice(0, 3);
  return (
    <SectionList
      sections={sections}
      keyExtractor={(l) => l.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <>
          {fresh.length > 0 && <Header>Зміни за останній місяць</Header>}
          {fresh.map((l) => (
            <Row key={l.id} icon="refresh" title={l.short} sub={state(l)} onPress={() => router.push(`/law/${l.id}`)} />
          ))}
          {last.length > 0 && <Header>Нещодавно відкриті</Header>}
          {last.map((r) => (
            <Row key={r.law + r.section} icon="time-outline" title={r.title} sub={getMeta(r.law)!.short}
              onPress={() => router.push(`/law/${r.law}/${r.section}`)} />
          ))}
        </>
      }
      renderSectionHeader={({ section }) => <Header>{section.title}</Header>}
      renderItem={({ item }) => (
        <Row title={item.short} sub={`№ ${item.num} від ${item.date}` + (isActive(item) ? '' : `\n${item.status}`)} onPress={() => router.push(`/law/${item.id}`)} />
      )}
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  );
}
