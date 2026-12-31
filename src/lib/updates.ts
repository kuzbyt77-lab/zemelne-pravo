import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { fetchedAt } from '../data';
import { checkAct, sortable } from './check';
import { bundled, getBody, getMeta, LawMeta, Section, setOverrides } from './laws';

// Браузер не дозволяє заголовок User-Agent, якого вимагає портал.
// Для вебверсії тексти щодня оновлює scripts/update-laws.js на боці розміщення.
export const supported = Platform.OS !== 'web';
const DAY = 24 * 3600 * 1000;
const KEY = 'zemelne-pravo-updates-v1';

type Saved = { bundle: string; checked: Record<string, number>; acts: Record<string, { meta: LawMeta; file?: string }> };
let saved: Saved = { bundle: fetchedAt, checked: {}, acts: {} };
let ready: Promise<void> | undefined;

type State = { running: boolean; done: number; total: number; error: boolean; last?: number };
let state: State = { running: false, done: 0, total: 0, error: false };
const listeners = new Set<() => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; listeners.forEach((f) => f()); };
export const useUpdateState = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => state, () => state);

const dir = () => new Directory(Paths.document, 'laws');
const persist = () => AsyncStorage.setItem(KEY, JSON.stringify(saved));
const lastFull = () => {
  const times = bundled.map((e) => saved.checked[e.meta.id]);
  return times.every(Boolean) ? Math.min(...times) : undefined;
};

function apply() {
  const over = new Map<string, { meta: LawMeta; load: () => Section[] }>();
  for (const e of bundled) {
    const act = saved.acts[e.meta.id];
    if (!act) continue;
    let body: Section[] | undefined;
    const { file } = act;
    over.set(e.meta.id, { meta: act.meta, load: file ? () => (body ??= JSON.parse(new File(dir(), file).textSync())) : e.load });
  }
  setOverrides(over);
}

async function restore() {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return;
  saved = JSON.parse(raw);
  const newApp = saved.bundle !== fetchedAt;
  for (const [id, act] of Object.entries(saved.acts)) {
    const base = bundled.find((e) => e.meta.id === id)?.meta;
    // Нова версія додатка могла принести свіжіші тексти, а файл міг зникнути
    const outdated = !base || (newApp && sortable(act.meta.edition) <= sortable(base.edition));
    let broken = false;
    if (act.file && !outdated) {
      try { broken = !JSON.parse(new File(dir(), act.file).textSync()).length; } catch { broken = true; }
    }
    if (outdated || broken) { delete saved.acts[id]; delete saved.checked[id]; }
  }
  if (newApp) saved = { ...saved, bundle: fetchedAt, checked: {} };
  apply();
  set({ last: lastFull() });
}

async function get(url: string) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 60000);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'OpenData' }, signal: abort.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function store(id: string, meta: LawMeta, body?: Section[]) {
  const previous = saved.acts[id]?.file;
  let file = previous;
  if (body) {
    if (!dir().exists) dir().create({ intermediates: true, idempotent: true });
    file = `${id}-${sortable(meta.edition)}.json`;
    const f = new File(dir(), file);
    if (!f.exists) f.create();
    await f.write(JSON.stringify(body));
  }
  saved.acts[id] = { meta: { ...meta, updatedAt: Date.now() }, file };
  return () => {
    if (previous && previous !== file) try { new File(dir(), previous).delete(); } catch {}
  };
}

// Перевіряє акти по одному. Перерваний обхід продовжиться з неперевірених.
export async function runUpdates(force = false) {
  if (!supported || state.running) return;
  set({ running: true, error: false, done: 0, total: 0 });
  let failures = 0;
  try {
    ready ??= restore();
    await ready.catch(() => { saved = { bundle: fetchedAt, checked: {}, acts: {} }; });
    const due = bundled.map((e) => e.meta.id)
      .filter((id) => force || Date.now() - (saved.checked[id] ?? 0) > DAY)
      .sort((a, b) => (saved.checked[a] ?? 0) - (saved.checked[b] ?? 0));
    set({ total: due.length });
    for (const id of due) {
      try {
        const found = await checkAct(getMeta(id)!, () => getBody(id), get);
        const cleanup = found && await store(id, found.meta, found.body);
        saved.checked[id] = Date.now();
        await persist();
        cleanup?.();
        if (found) apply();
        failures = 0;
      } catch {
        set({ error: true });
        // Три збої поспіль: немає мережі або портал недоступний
        if (++failures === 3) break;
      }
      set({ done: state.done + 1 });
      await new Promise((r) => setTimeout(r, 1000));
    }
  } catch {
    set({ error: true });
  } finally {
    set({ running: false, last: lastFull() });
  }
}
