import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Сповіщення надсилає щоденна перевірка на GitHub (scripts/notify.js), окремого сервера немає.
// Ключі створює сам пристрій; код із ними власник один раз зберігає як секрет репозиторію.
const KEY = 'zemelne-pravo-push-v1';
type Saved = { code: string; endpoint: string };
export type PushState = 'loading' | 'none' | 'denied' | 'off' | 'lost' | 'on';

const possible = () => Platform.OS === 'web' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const load = async (): Promise<Saved | null> => JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
const base64 = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function pushState(): Promise<{ state: PushState; code?: string }> {
  if (!possible()) return { state: 'none' };
  if (Notification.permission === 'denied') return { state: 'denied' };
  const saved = await load();
  if (!saved) return { state: 'off' };
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  // Телефон може сам скасувати підписку, тоді старий код уже не діє
  return sub?.endpoint === saved.endpoint && Notification.permission === 'granted' ? { state: 'on', code: saved.code } : { state: 'lost' };
}

// Сповіщення були ввімкнені, але телефон їх скасував або заборонив
export async function pushBroken() {
  if (!possible() || !(await load())) return false;
  return (await pushState()).state !== 'on';
}

// Викликати лише з натискання кнопки: інакше iPhone не покаже запит
export async function enablePush() {
  if (await Notification.requestPermission() !== 'granted') return;
  const reg = await navigator.serviceWorker.ready;
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub });
  const { endpoint, keys } = sub.toJSON();
  const code = base64(new TextEncoder().encode(JSON.stringify({ endpoint, keys, pub: base64(pub), key: d })));
  await AsyncStorage.setItem(KEY, JSON.stringify({ code, endpoint }));
}
