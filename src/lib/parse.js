// Перетворює HTML з порталу відкритих даних на розділи для додатка.
const slug = (nreg) =>
  nreg.toLowerCase().replace(/а-/, 'a-').replace(/б-/, 'b-').replace(/п$/, 'p').replace(/вр$/, 'vr').replace(/[^0-9a-z]+/g, '-');

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', laquo: '«', raquo: '»', copy: '©', deg: '°', minus: '−', times: '×', ndash: '–', mdash: '—', hellip: '…' };
const decode = (s) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m);

function clean(html) {
  return decode(html.replace(/\s*\n\s*/g, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
    .replace(/\[ image \]/g, '')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n')
    .replace(/(\d) - (\d+) \./g, '$1-$2.') // «Стаття 14 - 1 .» → «Стаття 14-1.»
    .replace(/(\d) - (\d)/g, '$1-$2')
    .replace(/(^|["«\s(])([а-яіїєґ]) - (\d+) ?(?=[)"»])/g, '$1$2-$3') // «в - 1)» → «в-1)»
    .replace(/ ([,;.)}])/g, '$1')
    .trim();
}

const body = (html) => {
  const start = html.indexOf('<div id=article>');
  const end = html.lastIndexOf('<hr>');
  if (start < 0 || end < start) throw new Error('Невідома структура сторінки');
  return html.slice(start, end);
};

function blocksOf(html) {
  const out = [];
  let anchor;
  for (const m of body(html).matchAll(/<table[\s\S]*?<\/table>|<(p|pre)\b[^>]*>[\s\S]*?<\/\1>|<a name="?(n\d+)"?><\/a>/gi)) {
    if (m[2]) { anchor = m[2]; continue; }
    const own = m[0].match(/<a name="?(n\d+)"?>/)?.[1];
    const a = own ?? anchor;
    anchor = undefined;
    if (/^<table/i.test(m[0])) {
      const rows = [...m[0].matchAll(/<tr[\s\S]*?(?=<tr|<\/table>)/gi)]
        .map((r) => [...r[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)(?=<t[dh]\b|<\/tr>|<tr|$)/gi)].map((c) => clean(c[1].replace(/<\/p>/gi, '<br>'))));
      const cells = rows.flat().filter(Boolean);
      if (!cells.length) continue;
      const label = cells.find((c) => /^(Додаток|ЗАТВЕРДЖЕНО|ПОГОДЖЕНО)/i.test(c));
      // Таблиці розмітки (шапка, підписи, гриф) показуємо звичайним текстом
      const layout = /border="?0/i.test(m[0]) && rows.length <= 8 && Math.max(...rows.map((r) => r.length)) <= 2;
      if (label && layout) out.push({ a, t: 'note', x: cells.join('\n'), label });
      else if (layout) out.push({ a, t: 'p', x: cells.join('\n') });
      else out.push({ a, t: 'table', x: rows.filter((r) => r.some(Boolean)).map((r) => r.map((c) => c.replace(/\n/g, ' ')).join('\t')).join('\n') });
    } else {
      const x = clean(m[0]);
      if (x) out.push({ a, t: /^\{[\s\S]*\}\.?$/.test(x) ? 'note' : 'p', x });
    }
  }
  return out;
}

const oneLine = (s) => s.replace(/\s+/g, ' ').trim();
const isNumbered = (x) => /^\d+(-\d+)?\. /.test(x);
const looksLikeHeading = (b) =>
  b.t === 'p' && b.x.length <= 180 && /^[А-ЯІЇЄҐ]/.test(b.x) && !/[.;:,]$/.test(b.x);

function sectionsOf(blocks) {
  const hasArticles = blocks.filter((b) => /^Стаття \d/.test(b.x)).length > 3;
  const out = [];
  let chapter = '', sub = '', cur;
  const open = (title, a) => {
    cur = { id: a ?? 's' + out.length, title, parent: [chapter, sub].filter((p) => p && p !== title).join(' / ') || undefined, blocks: [] };
    out.push(cur);
  };
  open('Вступна частина');
  let head = null; // абзац, який уже став заголовком
  blocks.forEach((b, i) => {
    if (b === head) return;
    const { label, ...block } = b;
    const x = oneLine(b.x);
    const next = blocks.slice(i + 1).find((n) => n.t !== 'note');
    if (hasArticles) {
      if (b.t === 'p' && /^Розділ\s+[IVXІХ\d]/i.test(x)) { chapter = x; sub = ''; return open(x, b.a); }
      if (b.t === 'p' && /^Глава\s+\d/i.test(x)) { sub = x; return open(x, b.a); }
      if (b.t === 'p' && /^Стаття \d/.test(x)) {
        // Коротка назва йде в заголовок; довга без назви лишається текстом статті
        const [, no, rest] = x.match(/^(Стаття \d+(?:-\d+)?)\.?\s*(.*)$/);
        const isTitle = rest && !rest.startsWith('{') && rest.length <= 400 && !/[;:]$/.test(rest) && !/\. /.test(rest.replace(/\bст\. /g, ''));
        open(isTitle ? `${no}. ${rest}` : no, b.a);
        if (!isTitle && rest) cur.blocks.push({ ...block, t: rest.startsWith('{') ? 'note' : 'p', x: rest });
        return;
      }
    } else if (label) {
      const annex = /^Додаток/i.test(label);
      chapter = sub = '';
      head = next && next.t === 'p' && next.x.length < 260 ? next : null;
      const name = head ? oneLine(head.x) : '';
      open(annex ? [oneLine(label.split('\n')[0]).replace(/ до .*$/, ''), name].filter(Boolean).join('. ') : name || 'Затверджений документ', b.a);
      if (!annex) chapter = name;
    } else if (/^[IVXІХ]+\. [А-ЯІЇЄҐ]/.test(x) && x.length <= 200) { sub = x; return open(x, b.a); }
    else if (looksLikeHeading(b) && next && next.t === 'p' && isNumbered(next.x) && !isNumbered(x)) return open(x, b.a);
    cur.blocks.push(block);
  });
  return out.filter((s) => s.blocks.length || /^Стаття/.test(s.title));
}

function fromText(txt) {
  const lines = txt.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim()).filter(Boolean);
  return lines.map((x) => ({ t: 'p', x }));
}

module.exports = { slug, clean, body, blocksOf, sectionsOf, fromText };
