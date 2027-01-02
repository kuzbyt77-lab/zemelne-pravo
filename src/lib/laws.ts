import { useSyncExternalStore } from 'react';
import { index } from '../data';
import changes from '../data/changes.json';

export type Block = { a?: string; t: 'p' | 'h' | 'note' | 'table'; x: string };
export type Section = { id: string; title: string; parent?: string; blocks: Block[] };
export type LawMeta = {
  id: string; nreg: string; cat: string; short: string; title: string; num: string;
  date: string; edition: string; status: string; sections: number;
  attach?: boolean; // текст додатка є лише у файлі Word
  newer?: string; // на порталі є новіша редакція, якої немає в додатку
  updatedAt?: number; // коли додаток сам отримав зміни
};
export type Law = LawMeta & { body: Section[] };

type Entry = { meta: LawMeta; load: () => Section[] };
let entries: Entry[] = index;
let laws: LawMeta[] = entries.map((e) => e.meta);
const listeners = new Set<() => void>();

export const bundled = index;
export const categories = [...new Set(laws.map((l) => l.cat))];
export const getMeta = (id: string) => laws.find((l) => l.id === id);
export const getBody = (id: string) => entries.find((e) => e.meta.id === id)?.load() ?? [];
export const loadLaw = (id: string): Law | undefined => {
  const meta = getMeta(id);
  return meta && { ...meta, body: getBody(id) };
};

// Завантажені редакції замінюють вбудовані
export function setOverrides(over: Map<string, Entry>) {
  entries = index.map((e) => over.get(e.meta.id) ?? e);
  laws = entries.map((e) => e.meta);
  corpus = undefined;
  listeners.forEach((f) => f());
}
export const useLaws = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => laws, () => laws);

export type Part = [op: '=' | '+' | '-', text: string, after?: string];
export type Change = { id?: string; title: string; kind: 'new' | 'gone' | 'edit'; parts: Part[][]; cut?: boolean };
export type Edition = { from: string; to: string; at: number; laws: { nreg: string; num: string; title: string }[]; sections: Change[] };
// Порівняння показуємо, лише якщо воно стосується редакції, яка зараз у додатку
export const getChanges = (id: string): Edition[] => {
  const list = (changes as unknown as Record<string, Edition[]>)[id] ?? [];
  return list[0]?.to === getMeta(id)?.edition ? list : [];
};
export const isActive = (l: LawMeta) => /^Чинний/.test(l.status);

const QUARTER = 92 * 24 * 3600 * 1000;
const time = (d: string) => Date.parse(d.split('.').reverse().join('-'));
// Коли акт востаннє змінився: дата редакції, а для втрати чинності час, коли додаток про це дізнався
export const changedAt = (l: LawMeta) => Math.max(time(l.newer ?? l.edition), isActive(l) ? 0 : l.updatedAt ?? 0);
export const isFresh = (l: LawMeta) => Date.now() - changedAt(l) < QUARTER;
// Стан акта, який користувач уже бачив або ще ні
export const versionOf = (l: LawMeta) => [l.newer ?? l.edition, isActive(l) ? '' : 'off'].join('');

export const sourceUrl = (l: { nreg: string }) =>
  'https://zakon.rada.gov.ua/laws/show/' + l.nreg.split('/').map(encodeURIComponent).join('/');

// Однакові апострофи, пробіли й регістр у запиті та в тексті
export const norm = (s: string) =>
  s.toLowerCase().replace(/[’ʼ`‘]/g, "'").replace(/[\s\u00a0]+/g, ' ');

// Відкидаємо відмінкові закінчення, щоб «земельний сервітут» знаходив і «земельного сервітуту»
const ENDING = /(ами|ями|ими|ого|ому|ої|ою|ею|ий|ій|их|им|ів|їв|ах|ях|ам|ям|ом|ем|єм|[аеєиіїоуюяйь])$/;
export const stems = (q: string) =>
  norm(q).split(/[^\p{L}\d'-]+/u).filter((w) => w.length > 1 || /\d/.test(w))
    .map((w) => (w.length > 4 && !/\d/.test(w) ? w.replace(ENDING, '') : w));

export type Hit = { law: LawMeta; section: string; title: string; snippet: string };

type Doc = { law: LawMeta; id: string; title: string; raw: string; low: string; lowTitle: string };
let corpus: Doc[] | undefined;
function getCorpus() {
  corpus ??= entries.flatMap((e) =>
    e.load().map((s) => {
      const raw = s.blocks.map((b) => b.x).join(' ').replace(/[\s\u00a0]+/g, ' ');
      return { law: e.meta, id: s.id, title: s.title, raw, low: norm(raw), lowTitle: norm(s.title) };
    }),
  );
  return corpus;
}

export function search(q: string, limit = 100): { hits: Hit[]; total: number } {
  const phrase = norm(q).trim();
  const words = stems(q);
  if (phrase.length < 2 || !words.length) return { hits: [], total: 0 };
  const scored: { score: number; doc: Doc; at: number }[] = [];
  for (const d of getCorpus()) {
    if (!words.every((w) => d.low.includes(w) || d.lowTitle.includes(w))) continue;
    const exact = d.low.indexOf(phrase);
    const score = (words.every((w) => d.lowTitle.includes(w)) ? 4 : 0) + (d.lowTitle.includes(phrase) ? 1 : 0) + (exact >= 0 ? 2 : 0);
    const at = exact >= 0 ? exact : Math.max(0, d.low.indexOf(words.reduce((a, b) => (b.length > a.length ? b : a))));
    scored.push({ score, doc: d, at });
  }
  scored.sort((a, b) => b.score - a.score);
  const hits = scored.slice(0, limit).map(({ doc, at }) => {
    const from = at > 50 ? doc.raw.indexOf(' ', at - 50) + 1 : 0;
    const end = doc.raw.length > at + 130 ? doc.raw.lastIndexOf(' ', at + 130) : doc.raw.length;
    return {
      law: doc.law, section: doc.id, title: doc.title,
      snippet: (from ? '…' : '') + doc.raw.slice(from, end) + (end < doc.raw.length ? '…' : ''),
    };
  });
  return { hits, total: scored.length };
}
