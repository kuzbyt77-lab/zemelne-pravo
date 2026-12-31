import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { categories, getChanges, getMeta, isActive, LawMeta, useLaws } from '../../lib/laws';
import { useStore } from '../../lib/store';
import { Card, Grid, Header } from '../../lib/ui';

const QUARTER = 92 * 24 * 3600 * 1000;
const time = (d: string) => Date.parse(d.split('.').reverse().join('-'));
// Коли акт востаннє змінився: дата редакції, а для втрати чинності час, коли додаток про це дізнався
const changedAt = (l: LawMeta) => Math.max(time(l.newer ?? l.edition), isActive(l) ? 0 : l.updatedAt ?? 0);
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'Кодекси': 'book-outline',
  'Землеустрій і кадастр': 'map-outline',
  'Оренда, обіг і торги': 'document-text-outline',
  'Оцінка земель': 'calculator-outline',
  'Реєстрація прав': 'key-outline',
  'Охорона і контроль': 'shield-checkmark-outline',
  'Господарства і забудова': 'business-outline',
};
// Дата нової редакції; якщо її ще немає в додатку або акт нечинний, картка попереджає кольором
const note = (l: LawMeta) => (!isActive(l) ? 'Нечинний' : l.newer ?? l.edition);
const open = (l: LawMeta) => router.push(`/law/${l.id}`);

export default function Home() {
  const { recent } = useStore();
  const laws = useLaws();
  const fresh = laws.filter((l) => Date.now() - changedAt(l) < QUARTER).sort((a, b) => changedAt(b) - changedAt(a));
  const last = recent.filter((r) => getMeta(r.law)).slice(0, 2);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      {categories.map((cat) => [
        <Header key={cat}>{cat}</Header>,
        <Grid key={cat + ':grid'} data={laws.filter((l) => l.cat === cat)} render={(l) => (
          <Card title={l.short} sub={isActive(l) ? `№ ${l.num}` : note(l)} icon={ICONS[cat] ?? 'document-outline'}
            tone={isActive(l) ? undefined : 'warn'} onPress={() => open(l)} />
        )} />,
      ])}
      {last.length > 0 && <Header>Нещодавно відкриті</Header>}
      <Grid data={last} render={(r) => (
        <Card icon="time-outline" title={r.title} sub={`№ ${getMeta(r.law)!.num}`} onPress={() => router.push(`/law/${r.law}/${r.section}`)} />
      )} />
      {fresh.length > 0 && <Header>Зміни за останній квартал</Header>}
      <Grid data={fresh} render={(l) => (
        <Card title={l.short} sub={note(l)} icon="refresh" tone={isActive(l) && !l.newer ? 'accent' : 'warn'}
          onPress={() => (isActive(l) && !l.newer && getChanges(l.id).length ? router.push(`/law/${l.id}/changes`) : open(l))} />
      )} />
    </ScrollView>
  );
}
