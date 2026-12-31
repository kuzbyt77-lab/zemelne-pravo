import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, type ScrollViewInstance, View } from 'react-native';
import { categories, getChanges, getMeta, isActive, LawMeta, useLaws } from '../../lib/laws';
import { pushBroken } from '../../lib/push';
import { useStore } from '../../lib/store';
import { Card, Grid, Header, useTheme } from '../../lib/ui';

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
  const c = useTheme();
  const { recent } = useStore();
  const [silent, setSilent] = useState(false);
  useFocusEffect(useCallback(() => {
    const check = () => { pushBroken().then(setSilent).catch(() => {}); };
    check();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, []));
  // Зі сповіщення одразу показуємо зміни, вони внизу
  const { new: fromPush } = useLocalSearchParams<{ new?: string }>();
  const view = useRef<ScrollViewInstance>(null);
  const moved = useRef(false);
  const laws = useLaws();
  const fresh = laws.filter((l) => Date.now() - changedAt(l) < QUARTER).sort((a, b) => changedAt(b) - changedAt(a));
  const last = recent.filter((r) => getMeta(r.law)).slice(0, 2);
  return (
    <ScrollView ref={view} contentContainerStyle={{ paddingBottom: 24 }}>
      {silent && (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/about')}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, margin: 16, marginBottom: 0, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: c.warn, backgroundColor: c.card, opacity: pressed ? 0.6 : 1 })}>
          <Ionicons name="notifications-off-outline" size={24} color={c.warn} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.warn, fontSize: 16, lineHeight: 22 }}>Сповіщення вимкнулися</Text>
            <Text style={{ color: c.text, fontSize: 14, lineHeight: 20 }}>Натисніть, щоб увімкнути їх знову</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.sub} />
        </Pressable>
      )}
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
      {fresh.length > 0 && (
        <View onLayout={(e) => { if (fromPush && !moved.current) { moved.current = true; view.current?.scrollTo({ y: e.nativeEvent.layout.y, animated: false }); } }}>
          <Header>Зміни за останній квартал</Header>
        </View>
      )}
      <Grid data={fresh} render={(l) => (
        <Card title={l.short} sub={note(l)} icon="refresh" tone={isActive(l) && !l.newer ? 'accent' : 'warn'}
          onPress={() => (isActive(l) && !l.newer && getChanges(l.id).length ? router.push(`/law/${l.id}/changes`) : open(l))} />
      )} />
    </ScrollView>
  );
}
