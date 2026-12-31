const test = require('node:test');
const assert = require('node:assert');
const { checkAct } = require('../src/lib/check');

const meta = { nreg: '1-20', edition: '01.01.2026', status: 'Чинний', title: 'Акт', sections: 1 };
const long = 'Текст статті. '.repeat(100);
const old = () => [{ id: 'n1', title: 'Вступна частина', blocks: [{ t: 'p', x: long }] }];
const portal = ({ datred = 20260201, status = 5, stan = 'Чинний', shown = '01.02.2026', text = long, nreg = '1-20' } = {}) => async (url) =>
  url.includes('/card/')
    ? JSON.stringify({ nreg, datred, status, nazva: 'Акт' })
    : `<meta name="Stan" content="${stan}"><meta name="Nreg" content="${nreg}"><h3>Текст документа від ${shown}:</h3><div id=article>\n<p><a name="n1"></a>${text}</p></div><hr>`;

test('без змін нічого не завантажує', async () => {
  assert.equal(await checkAct(meta, old, portal({ datred: 20260101 })), null);
});
test('нова редакція замінює текст', async () => {
  const r = await checkAct(meta, old, portal({ text: long + 'Нове.' }));
  assert.equal(r.meta.edition, '01.02.2026');
  assert.match(r.body[0].blocks[0].x, /Нове\.$/);
});
test('втрата чинності змінює стан', async () => {
  const r = await checkAct(meta, old, portal({ datred: 20260101, status: 1, stan: 'Втратив чинність', shown: '01.01.2026' }));
  assert.equal(r.meta.status, 'Втратив чинність');
});
test('підозріло короткий текст не замінює попередній', async () => {
  const r = await checkAct(meta, old, portal({ text: 'Помилка' }));
  assert.equal(r.body, undefined);
  assert.equal(r.meta.newer, '01.02.2026');
  assert.equal(r.meta.edition, '01.01.2026');
  // Та сама нова редакція вдруге не вважається зміною
  assert.equal(await checkAct(r.meta, old, portal()), null);
});
test('акт із файлом Word лише позначається', async () => {
  const r = await checkAct({ ...meta, attach: true }, old, portal());
  assert.deepEqual([r.body, r.meta.newer], [undefined, '01.02.2026']);
});
test('чужий або неузгоджений текст відхиляється', async () => {
  await assert.rejects(checkAct(meta, old, portal({ shown: '01.03.2026' })));
  await assert.rejects(checkAct(meta, old, portal({ nreg: '2-20' })));
});
