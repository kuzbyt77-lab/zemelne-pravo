const test = require('node:test');
const assert = require('node:assert');
const { changesOf } = require('../src/lib/diff');
const sec = (id, title, ...x) => ({ id, title, blocks: x.map((t) => ({ t: t.startsWith('{') ? 'note' : 'p', x: t })) });
const side = (parts, skip) => parts.filter(([op]) => op !== skip).map(([, v]) => v).join('');

test('однакові редакції не дають змін', () => {
  assert.deepEqual(changesOf([sec('n1', 'Стаття 1. Назва', 'Текст об’єкта.')], [sec('n9', 'Стаття 1. Назва', "Текст  об'єкта.")]), []);
});
test('зміна всередині абзацу показує лише змінені слова', () => {
  const a = 'Оренда надається на строк не менше 30 років.', b = 'Оренда надається на строк, не менший за 7 років.';
  const [c] = changesOf([sec('n1', 'Стаття 1. Назва', 'Перший.', a)], [sec('n1', 'Стаття 1. Назва', 'Перший.', b)]);
  assert.equal(c.kind, 'edit');
  assert.equal(c.parts.length, 1);
  assert.equal(side(c.parts[0], '+'), a);
  assert.equal(side(c.parts[0], '-'), b);
});
test('нові й вилучені статті, пункти та абзаци', () => {
  const c = changesOf([sec('n1', 'Стаття 1. А', 'Один.', 'Два.'), sec('n2', 'Стаття 2. Б', 'Старе.')],
    [sec('n1', 'Стаття 1. А', 'Один.', 'Цілком інше.', 'Два.'), sec('n3', 'Стаття 1-1. В', 'Нове.')]);
  assert.deepEqual(c.map((s) => [s.kind, s.title]), [['edit', 'Стаття 1. А'], ['new', 'Стаття 1-1. В'], ['gone', 'Стаття 2. Б']]);
  assert.deepEqual(c[0].parts, [[['+', 'Цілком інше.']]]);
});
test('службова довідка про зміни не вважається зміною, а виключення пункту видно', () => {
  const t = 'Стаття 1. А';
  assert.deepEqual(changesOf([sec('n1', t, 'Один.')], [sec('n1', t, 'Один.', '{Стаття 1 із змінами, внесеними згідно із Законом № 5}')]), []);
  const [c] = changesOf([sec('n1', t, '1. Один.', '2. Два.')], [sec('n1', t, '1. Один.', '{Пункт 2 виключено на підставі Закону № 5}')]);
  assert.deepEqual(c.parts.map((p) => p[0][0]).sort(), ['+', '-']);
});
