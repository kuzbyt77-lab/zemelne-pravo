// npm run changes: порівнює всі редакції актів за останні три місяці й доповнює src/data/changes.json.
const { blocksOf, sectionsOf } = require('../src/lib/parse');
const { readIndex, readBody } = require('./data-files');
const { record, recent } = require('./changes');
const API = 'https://data.rada.gov.ua/laws';
const date = (n) => String(n).replace(/^(\d{4})(\d\d)(\d\d)$/, '$3.$2.$1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = new Map();

async function get(url) {
  if (cache.has(url)) return cache.get(url);
  await sleep(700); // портал просить не поспішати
  const res = await fetch(url, { headers: { 'User-Agent': 'OpenData' }, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (url.includes('/card/')) cache.set(url, text);
  return text;
}

(async () => {
  for (const meta of readIndex().metas) {
    // Текст типового договору є лише у файлі Word, порівняти його не можна
    if (meta.attach || !recent(meta.edition)) continue;
    const p = meta.nreg.split('/').map(encodeURIComponent).join('/');
    try {
      const card = JSON.parse(await get(`${API}/card/${p}.json`));
      const current = +meta.edition.split('.').reverse().join('');
      const eds = card.eds.filter((e) => e.datred <= current).sort((a, b) => a.datred - b.datred);
      const first = eds.findIndex((e) => recent(date(e.datred)));
      if (first < 1) { console.log(`${meta.nreg}: немає попередньої редакції`); continue; }
      let before;
      for (let i = first - 1; i < eds.length; i++) {
        const ed = date(eds[i].datred);
        let body;
        if (ed === meta.edition) body = readBody(meta.id);
        else {
          const html = await get(`${API}/show/${p}/ed${eds[i].datred}`);
          if (html.match(/Текст документа від (\d\d\.\d\d\.\d{4})/)?.[1] !== ed) throw new Error(`не та редакція замість ${ed}`);
          body = sectionsOf(blocksOf(html));
        }
        if (before) {
          const basis = String(eds[i].pidstava ?? '').split(',').map((s) => s.trim()).filter(Boolean);
          await record({ id: meta.id, from: before.ed, to: ed, oldBody: before.body, newBody: body, basis, get });
          console.log(`${meta.nreg}: ${before.ed} → ${ed}`);
        }
        before = { ed, body };
      }
    } catch (e) { process.exitCode = 1; console.error(`ПОМИЛКА ${meta.nreg}: ${e.message}`); }
  }
})();
