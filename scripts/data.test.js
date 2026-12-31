const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { clean, body, slug, blocksOf, sectionsOf } = require('../src/lib/parse');
const dir = path.join(__dirname, '..', 'src', 'data', 'laws');
const read = (id) => JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));

test('індекси статей зберігаються', () => {
  assert.equal(clean('<p>Стаття 14 - 1 . Назва</p>'), 'Стаття 14-1. Назва');
});
test('кожен акт має текст і унікальні ідентифікатори розділів', () => {
  for (const { nreg } of require('./catalog.json')) {
    const s = read(slug(nreg));
    assert.ok(s.length, nreg);
    assert.equal(new Set(s.map((x) => x.id)).size, s.length, 'повтор id: ' + nreg);
  }
});
test('Земельний кодекс: статті йдуть за зростанням ', () => {
  const n = read('2768-14').map((s) => s.title.match(/^Стаття (\d+)(?:-(\d+))?/)).filter(Boolean).map((m) => +m[1] + (+m[2] || 0) / 100);
  assert.ok(n.length > 200);
  for (let i = 1; i < n.length; i++) assert.ok(n[i] > n[i - 1], `${n[i - 1]} → ${n[i]}`);
});
test('жодне слово оригіналу не загублене', { skip: !process.env.LAWS_CACHE }, () => {
  const bad = [];
  const words = (s) => (s.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).sort();
  for (const { nreg } of require('./catalog.json')) {
    const html = fs.readFileSync(path.join(process.env.LAWS_CACHE, slug(nreg) + '.html'), 'utf8');
    const raw = words(clean(body(html).replace(/<\/(p|td|tr|div)>/g, '<br>')));
    const count = new Map();
    for (const w of raw) count.set(w, (count.get(w) ?? 0) + 1);
    const got = sectionsOf(blocksOf(html)).flatMap((s) => [s.title, s.parent ?? '', ...s.blocks.map((b) => b.x)]).join(' ');
    for (const w of words(got)) count.set(w, (count.get(w) ?? 0) - 1);
    const lost = [...count].filter(([, c]) => c > 0);
    if (lost.length) bad.push([nreg, lost.length, JSON.stringify(lost.slice(0, 12))].join(' '));
  }
  assert.deepEqual(bad, []);
});
