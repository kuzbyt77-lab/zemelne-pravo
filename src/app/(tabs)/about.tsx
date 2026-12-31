import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { fetchedAt } from '../../data';
import { useLaws } from '../../lib/laws';
import { useStore } from '../../lib/store';
import { enablePush, PushState, pushState } from '../../lib/push';
import { Header, Row, useTheme } from '../../lib/ui';
import { runUpdates, supported, useUpdateState } from '../../lib/updates';

export default function About() {
  const c = useTheme();
  const { fontSize, setFontSize } = useStore();
  const laws = useLaws();
  const u = useUpdateState();
  const [checked, setChecked] = useState('');
  const [push, setPush] = useState<{ state: PushState; code?: string }>({ state: 'loading' });
  const [note, setNote] = useState('');
  const refresh = () => pushState().then(setPush).catch(() => setPush({ state: 'none' }));
  useFocusEffect(useCallback(() => { refresh(); }, []));
  const enable = async () => {
    setNote('Зачекайте…');
    try { await enablePush(); setNote(''); } catch { setNote('Не вдалося ввімкнути. Перевірте інтернет і спробуйте ще раз.'); }
    refresh();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(push.code!); setNote('Код скопійовано.'); } catch { setNote('Не вдалося скопіювати код.'); }
  };
  useEffect(() => {
    if (supported) return;
    // Файл із часом останньої звірки створює щоденне оновлення
    fetch(process.env.EXPO_BASE_URL + '/checked.json').then((r) => r.json())
      .then((j) => setChecked(new Date(j.at).toLocaleString('uk-UA', { dateStyle: 'short', timeStyle: 'short' }))).catch(() => {});
  }, []);
  const when = u.last ? new Date(u.last).toLocaleString('uk-UA', { dateStyle: 'short', timeStyle: 'short' }) : 'ще не було';
  const line = u.running ? `Перевіряємо: ${u.done} з ${u.total}` : u.error ? 'Не вдалося перевірити всі акти. Спробуємо ще раз пізніше.' : `Остання повна перевірка: ${when}`;
  const p = { color: c.text, fontSize: 16, lineHeight: 23, paddingHorizontal: 16, marginBottom: 10 } as const;
  const btn = { width: 48, height: 44, borderRadius: 10, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <Header>Розмір тексту</Header>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Зменшити текст" style={btn} onPress={() => setFontSize(fontSize - 1)}><Text style={{ color: c.text, fontSize: 15 }}>А−</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Збільшити текст" style={btn} onPress={() => setFontSize(fontSize + 1)}><Text style={{ color: c.text, fontSize: 20 }}>А+</Text></Pressable>
        <Text style={{ color: c.text, fontSize, flex: 1 }}>Зразок тексту статті</Text>
      </View>
      <Header>Оновлення актів</Header>
      <Text style={p}>{supported
        ? 'Коли додаток відкритий і є інтернет, він раз на добу звіряє акти з порталом Верховної Ради та сам завантажує нові редакції.'
        : 'Тексти щодня автоматично звіряються з порталом Верховної Ради. Відкрийте додаток з інтернетом, і він сам завантажить зміни. Нові тексти з’являться після наступного відкриття.'}</Text>
      {!!checked && <Text style={p}>Остання звірка: {checked}.</Text>}
      {supported && <Row title={u.running ? 'Триває перевірка' : 'Перевірити зараз'} sub={line} icon="refresh" onPress={() => runUpdates(true)} />}
      {!supported && push.state !== 'loading' && (
        <>
          <Header>Сповіщення про зміни</Header>
          {push.state === 'none' && <Text style={p}>Тут сповіщення недоступні. На iPhone відкрийте додаток з початкового екрана, а не в Safari.</Text>}
          {push.state === 'denied' && <Text style={p}>Сповіщення заборонено. Дозвольте їх у налаштуваннях телефона: «Сповіщення», потім «Земельне право».</Text>}
          {push.state === 'lost' && <Text style={p}>Телефон скасував попередню підписку. Увімкніть сповіщення знову й збережіть новий код на GitHub замість старого.</Text>}
          {(push.state === 'off' || push.state === 'lost') && <Row title="Увімкнути сповіщення" icon="notifications-outline" onPress={enable} />}
          {push.state === 'on' && (
            <>
              <Text style={p}>Дозвіл надано. Щоб сповіщення надходили, код цього пристрою має бути збережений на GitHub. Прогорніть там сторінку вниз. Якщо PUSH_CODE уже є в списку, натисніть олівець біля нього та вставте новий код. Якщо немає, натисніть New repository secret, у полі Name напишіть PUSH_CODE, у поле Secret вставте код. Нікому його не надсилайте.</Text>
              <Row title="1. Скопіювати код" icon="copy-outline" onPress={copy} />
              <Row title="2. Відкрити GitHub" icon="open-outline" onPress={() => WebBrowser.openBrowserAsync('https://github.com/kuzbyt77-lab/zemelne-pravo/settings/secrets/actions')} />
            </>
          )}
          {!!note && <Text accessibilityLiveRegion="polite" style={{ ...p, marginTop: 10 }}>{note}</Text>}
        </>
      )}
      <Header>Джерело текстів</Header>
      <Text style={p}>Тексти {laws.length} актів узято з бази «Законодавство України» на порталі Верховної Ради України. Дата вбудованих текстів: {fetchedAt}.</Text>
      <Row title="zakon.rada.gov.ua" icon="open-outline" onPress={() => WebBrowser.openBrowserAsync('https://zakon.rada.gov.ua')} />
      <Header>Важливо</Header>
      <Text style={p}>Це незалежний довідковий додаток. Він не представляє Верховну Раду України чи інший державний орган, не є офіційним виданням і не замінює юридичну консультацію.</Text>
      <Text style={p}>Зміни на порталі та в додатку можуть з’являтися із затримкою. Перед прийняттям рішень звіряйте чинну редакцію на офіційному сайті: посилання є на сторінці кожного акта.</Text>
      <Header>Конфіденційність</Header>
      <Text style={p}>Додаток не збирає персональних даних. Щоб перевірити зміни в актах, він звертається до {supported ? 'data.rada.gov.ua' : 'сайту, на якому розміщений,'} і не надсилає туди відомостей про вас чи ваші пошуки; як і будь-який сайт, цей сайт бачить IP-адресу. Закладки та налаштування зберігаються лише на вашому пристрої. Якщо ввімкнути сповіщення, їх доставляє служба виробника телефона або браузера.</Text>
    </ScrollView>
  );
}
