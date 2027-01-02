// Порівнює дві редакції акта й повертає лише те, що змінилося.
// Частини абзацу: ['=', текст] без змін, ['+', текст] додано, ['-', текст] вилучено.

// Найдовша спільна підпослідовність → [[знак, елемент]]
function lcs(a, b, same = (x, y) => x === y) {
  let s = 0, e = 0;
  while (s < a.length && s < b.length && same(a[s], b[s])) s++;
  while (e < a.length - s && e < b.length - s && same(a[a.length - 1 - e], b[b.length - 1 - e])) e++;
  const x = a.slice(s, a.length - e), y = b.slice(s, b.length - e), w = y.length + 1;
  const out = b.slice(0, s).map((v) => ['=', v]);
  if (x.length * y.length > 6e6) out.push(...x.map((v) => ['-', v]), ...y.map((v) => ['+', v]));
  else {
    const t = new Uint16Array((x.length + 1) * w);
    for (let i = x.length - 1; i >= 0; i--)
      for (let j = y.length - 1; j >= 0; j--)
        t[i * w + j] = same(x[i], y[j]) ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
    let i = 0, j = 0;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && same(x[i], y[j])) { out.push(['=', y[j]]); i++; j++; }
      else if (i < x.length && (j === y.length || t[(i + 1) * w + j] >= t[i * w + j + 1])) out.push(['-', x[i++]]);
      else out.push(['+', y[j++]]);
    }
  }
  return out.concat(b.slice(b.length - e).map((v) => ['=', v]));
}

// Портал час від часу міняє пробіли, апострофи й лапки: це не зміна закону
const plain = (s) => s.replace(/[’ʼ`‘]/g, "'").replace(/[“”„]/g, '"').replace(/[‐‑–—−]/g, '-').replace(/\s+/g, ' ').trim();
const words = (s) => s.match(/\s+|[^\s.,;:()"«»]+|[.,;:()"«»]/g) ?? [];

// Склеює сусідні частини; окремий пробіл між двома змінами теж належить до зміни
function join(parts) {
  const out = [];
  let del = '', ins = '';
  const flush = () => { if (del) out.push(['-', del]); if (ins) out.push(['+', ins]); del = ins = ''; };
  parts.forEach(([op, v], i) => {
    if (op === '-') del += v;
    else if (op === '+') ins += v;
    else if (/^\s+$/.test(v) && (del || ins) && parts[i + 1] && parts[i + 1][0] !== '=') { if (del) del += v; if (ins) ins += v; }
    else { flush(); const last = out[out.length - 1]; if (last && last[0] === '=') last[1] += v; else out.push(['=', v]); }
  });
  flush();
  return out;
}

// Довгий незмінний текст навколо зміни скорочуємо
function shorten(parts) {
  return parts.map(([op, v], i) => {
    if (op !== '=' || v.length < 260) return [op, v];
    const head = i ? v.slice(0, v.lastIndexOf(' ', 110)) : '';
    const tail = i < parts.length - 1 ? v.slice(v.indexOf(' ', v.length - 110) + 1) : '';
    return ['=', head + (head ? ' … ' : '… ') + tail];
  });
}

function paragraph(a, b) {
  const raw = lcs(words(a), words(b), (x, y) => x === y || plain(x) === plain(y));
  const kept = raw.reduce((n, [op, v]) => n + (op === '=' ? v.trim().length : 0), 0);
  // Майже нічого спільного: зрозуміліше показати старий і новий абзаци окремо
  return kept < 0.4 * Math.min(a.length, b.length) ? null : shorten(join(raw));
}

// Довідка «Із змінами, внесеними згідно із Законом…» є в кожній зміні й нічого не пояснює
const service = (b) => b.t === 'note' && /(змінами, внесеними|в редакції|доповнено|зі? змінами|щодо набрання чинності|Зміни до)/i.test(b.x);
// Гриф додатка вже є в його назві, а посилання на рисунки змінюються без зміни змісту
const junk = (x) => /^Додаток[^\n]*\nдо [^\n]*$/.test(x) || /^\[#a href=[^\]]*\]\[?#?\/?a?#?\]?$/.test(x);
const lines = (s) => s.blocks.filter((b) => !service(b))
  .flatMap((b) => (b.t === 'table' ? b.x.split('\n').map((r) => r.split('\t').filter(Boolean).join(' | ')) : [b.x])).filter((x) => !junk(x));

// Вилучений абзац пам'ятає кінець попереднього, щоб показати його на своєму місці в статті
const bare = (s) => s.replace(/\s+/g, '');
const tail = (s) => bare(s).slice(-60);

function compare(a, b) {
  const out = [];
  let del = [], ins = [], prev = '';
  const add = (line, parts = [['+', line]]) => { out.push(parts); prev = line; };
  const flush = () => {
    // Старий абзац шукає найсхожіший новий, порядок зберігається
    let from = 0;
    for (const d of del) {
      let hit = -1, parts;
      for (let k = from; k < ins.length && k < from + 40; k++) { parts = paragraph(d, ins[k]); if (parts) { hit = k; break; } }
      if (hit < 0) { out.push([['-', d, tail(prev)]]); continue; }
      while (from < hit) add(ins[from++]);
      add(ins[hit], parts);
      from = hit + 1;
    }
    while (from < ins.length) add(ins[from++]);
    del = []; ins = [];
  };
  for (const [op, v] of lcs(a, b, (x, y) => x === y || plain(x) === plain(y))) {
    if (op === '-') del.push(v); else if (op === '+') ins.push(v); else { flush(); prev = v; }
  }
  flush();
  return out;
}

const key = (s) => s.title.match(/^Стаття \d+(-\d+)?/)?.[0];

// → [{ id?, title, kind: 'new' | 'gone' | 'edit', parts }]
function changesOf(oldBody, newBody) {
  const left = new Set(oldBody);
  const find = (s, test) => { for (const o of left) if (test(o)) { left.delete(o); return o; } };
  const pairs = new Map();
  const tests = [(s) => (o) => !!key(s) && key(o) === key(s) && o.parent === s.parent, (s) => (o) => !!key(s) && key(o) === key(s),
    (s) => (o) => !key(s) && !key(o) && o.id === s.id && /^n/.test(s.id), (s) => (o) => !key(s) && o.title === s.title];
  for (const t of tests) for (const s of newBody) if (!pairs.has(s)) { const o = find(s, t(s)); if (o) pairs.set(s, o); }
  const out = [];
  for (const s of newBody) {
    const o = pairs.get(s);
    const parts = o ? compare([o.title, ...lines(o)], [s.title, ...lines(s)]) : lines(s).map((x) => [['+', x]]);
    if (parts.length || !o) out.push({ id: s.id, title: s.title, kind: o ? 'edit' : 'new', parts });
  }
  for (const o of left) out.push({ title: o.title, kind: 'gone', parts: lines(o).map((x) => [['-', x]]) });
  return out;
}

// Накладає частини абзацу на його повний текст: розгортає скорочене «…» і повертає пробіли.
// → null, якщо це інший абзац
function fit(line, parts) {
  const at = []; // де в рядку стоїть кожен непробільний знак
  for (let i = 0; i < line.length; i++) if (/\S/.test(line[i])) at.push(i);
  const esc = (s) => '(' + bare(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')';
  const m = bare(line).match(new RegExp('^' + parts.map(([op, v]) => (op === '-' ? '' : v.split('…').map(esc).join('([^]*?)'))).join('') + '$'));
  if (!m) return null;
  let pos = 0, group = 1;
  return parts.map(([op, v]) => {
    if (op === '-') return [op, v];
    const from = pos;
    for (let n = v.split('…').length * 2 - 1; n > 0; n--) pos += m[group++].length;
    return [op, line.slice(from ? at[from] ?? line.length : 0, at[pos] ?? line.length)];
  });
}

// Розкладає зміни по повному тексту статті.
// → { title?, items: [{ b, parts? } | { b, rows } | { gone }], rest: [вилучене, місце якого невідоме] }
function overlay(section, change) {
  const refs = [{ x: section.title }];
  for (const b of section.blocks) {
    if (b.t === 'table') b.x.split('\n').forEach((r, row) => refs.push({ b, row, x: r.split('\t').filter(Boolean).join(' | ') }));
    else refs.push({ b, x: b.x, skip: service(b) });
  }
  const rest = [];
  let cursor = 0;
  if (change.kind === 'new') refs[0].parts = [['+', section.title]];
  for (const p of change.parts) {
    if (p.every(([op]) => op === '-')) {
      const [, text, prev] = p[0];
      let i = prev ? refs.findIndex((r, k) => k >= cursor - 1 && !r.skip && bare(r.x).endsWith(prev)) : -1;
      if (i < 0) rest.push(text); else { (refs[i].gone ??= []).push(text); cursor = Math.max(cursor, i); }
      continue;
    }
    const look = (from) => {
      for (let k = from; k < refs.length; k++) {
        const parts = !refs[k].parts && !refs[k].skip && fit(refs[k].x, p);
        if (parts) { refs[k].parts = parts; cursor = k + 1; return true; }
      }
    };
    if (!look(cursor)) look(0);
  }
  const items = (refs[0].gone ?? []).map((gone) => ({ gone }));
  for (const r of refs.slice(1)) {
    if (r.row === undefined) {
      items.push({ b: r.b, parts: r.parts });
      for (const gone of r.gone ?? []) items.push({ gone });
    } else {
      if (!r.row) items.push({ b: r.b, rows: [] });
      const { rows } = items[items.length - 1];
      const cells = r.b.x.split('\n')[r.row].split('\t');
      rows.push({ cells: r.parts ? split(cells, r.parts) : cells });
      for (const gone of r.gone ?? []) rows.push({ gone });
    }
  }
  return { title: refs[0].parts, items, rest };
}

// Розносить зміни рядка таблиці по його клітинках
function split(cells, parts) {
  const out = [[]];
  for (const [op, v] of parts) {
    if (op === '-') { out[out.length - 1].push([op, v.replace(/\s*\|\s*/g, ' ')]); continue; }
    v.split(/\s*\|\s*/).forEach((t, i) => { if (i) out.push([]); if (t) out[out.length - 1].push([op, t]); });
  }
  let n = 0;
  // Якщо риска була в самому тексті клітинки, позначаємо рядок цілком
  return out.length === cells.filter(Boolean).length ? cells.map((c) => (c ? out[n++] : '')) : cells.map((c) => (c ? [['+', c]] : ''));
}

module.exports = { changesOf, overlay };
