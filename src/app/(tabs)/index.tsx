import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { categories, getMeta, isActive, LawMeta, useLaws } from '../../lib/laws';
import { useStore } from '../../lib/store';
import { Card, Grid, Header, Row } from '../../lib/ui';

const MONTH = 30 * 24 * 3600 * 1000;
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'Кодекси': 'book-outline',
  'Землеустрій і кадастр': 'map-outline',
  'Оренда, обіг і торги': 'document-text-outline',
  'Оцінка земель': 'calculator-outline',
  'Реєстрація прав': 'key-outline',
  'Охорона і контроль': 'shield-checkmark-outline',
  'Господарства і забудова': 'business-outline',
};
const state = (l: LawMeta) =>
  !isActive(l) ? l.status : l.newer ? `Є нова редакція від ${l.newer}` : `Редакція від ${l.edition}`;
const open = (l: LawMeta) => router.push(`/law/${l.id}`);

export default function Home() {
  const { recent } = useStore();
  const laws = useLaws();
  const fresh = laws.filter((l) => l.updatedAt && Date.now() - l.updatedAt < MONTH).sort((a, b) => b.updatedAt! - a.updatedAt!);
  const last = recent.filter((r) => getMeta(r.law)).slice(0, 3);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      {last.length > 0 && <Header>Нещодавно відкриті</Header>}
      {last.map((r) => (
        <Row card key={r.law + r.section} icon="time-outline" title={r.title} sub={getMeta(r.law)!.short}
          onPress={() => router.push(`/law/${r.law}/${r.section}`)} />
      ))}
      {fresh.length > 0 && <Header>Зміни за останній місяць</Header>}
      <Grid data={fresh} render={(l) => (
        <Card title={l.short} sub={state(l)} icon="refresh" tone={isActive(l) ? 'accent' : 'warn'} onPress={() => open(l)} />
      )} />
      {categories.map((cat) => [
        <Header key={cat}>{cat}</Header>,
        <Grid key={cat + ':grid'} data={laws.filter((l) => l.cat === cat)} render={(l) => (
          <Card title={l.short} sub={isActive(l) ? `№ ${l.num}\nвід ${l.date}` : l.status} icon={ICONS[cat] ?? 'document-outline'}
            tone={isActive(l) ? undefined : 'warn'} onPress={() => open(l)} />
        )} />,
      ])}
    </ScrollView>
  );
}
