import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { getBody, getChanges, getMeta } from './laws';

const KEY = 'zemelne-pravo-place-v1';
type Place = { path: string; y?: number };
let place: Place = { path: '/' };
const save = () => { AsyncStorage.setItem(KEY, JSON.stringify(place)).catch(() => {}); };

// Прокрутка статті, на якій зупинилися: віддається один раз після запуску
let pending: Place | undefined;
export function takeScroll(path: string) {
  const y = pending?.path === path ? pending.y : undefined;
  if (pending?.path === path) pending = undefined;
  return y ?? 0;
}
export function saveScroll(path: string, y: number) {
  if (place.path === path) { place = { path, y: Math.round(y) }; save(); }
}

function reopen(path: string) {
  const [, root, id, section] = path.split('/');
  if (root !== 'law') {
    if (['search', 'bookmarks', 'about'].includes(root)) router.navigate(path as '/search');
    return;
  }
  if (!getMeta(id)) return;
  router.push(`/law/${id}`);
  if (section === 'changes') { if (getChanges(id).length) router.push(`/law/${id}/changes`); return; }
  if (section && getBody(id).some((s) => s.id === section)) router.push(`/law/${id}/${section}`);
}

// Після запуску повертає на екран, відкритий останнім
export function Resume() {
  const path = usePathname();
  const first = useRef(path);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const last: Place = JSON.parse(raw);
        // Сторінку перезавантажено на місці або щойно запущено з головного екрана
        if (first.current === '/' || first.current === last.path) { pending = last; place = last; }
        // Зі сповіщення про кілька актів відкриваємо головний екран
        const fromPush = Platform.OS === 'web' && /[?&]new=/.test(location.search);
        if (first.current === '/' && last.path !== '/' && !fromPush) reopen(last.path);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready && place.path !== path) { place = { path }; save(); }
  }, [path, ready]);
  return null;
}
