// Завантажує картки й тексти актів з порталу відкритих даних Верховної Ради.
// Запити йдуть послідовно з паузою, як просить портал.
const fs = require('fs');
const path = require('path');
const { slug } = require('../src/lib/parse');
const dir = path.resolve(process.argv[2] || '.cache');
const catalog = require('./catalog.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, file) {
  if (fs.existsSync(file)) return;
  const res = await fetch(url, { headers: { 'User-Agent': 'OpenData' } });
  const body = Buffer.from(await res.arrayBuffer());
  await sleep(1500);
  if (!res.ok || !body.length) throw new Error(`HTTP ${res.status}`);
  fs.writeFileSync(file, body);
}

(async () => {
  fs.mkdirSync(dir, { recursive: true });
  let failed = 0;
  for (const { nreg, attach } of catalog) {
    const p = nreg.split('/').map(encodeURIComponent).join('/');
    try {
      await get(`https://data.rada.gov.ua/laws/card/${p}.json`, path.join(dir, slug(nreg) + '.json'));
      await get(`https://data.rada.gov.ua/laws/show/${p}`, path.join(dir, slug(nreg) + '.html'));
      const html = fs.readFileSync(path.join(dir, slug(nreg) + '.html'), 'utf8');
      // Текст самого типового договору портал віддає лише файлом Word
      if (attach) for (const [, name, doc] of html.matchAll(/href="!(f(\d+)n\d+\.docx?)"/g))
        await get(`https://data.rada.gov.ua/laws/file/text/${Math.floor(doc / 1000)}/${name}`, path.join(dir, name));
      console.log('ok', nreg);
    } catch (e) { failed++; console.error('ПОМИЛКА', nreg, e.message); }
  }
  process.exitCode = failed ? 1 : 0;
})();
