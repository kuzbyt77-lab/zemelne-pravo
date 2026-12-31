// npm run laws: завантажує акти з порталу й перебудовує src/data.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { slug, blocksOf, sectionsOf, fromText } = require('../src/lib/parse');
const { writeIndex } = require('./data-files');
const cache = path.resolve(process.argv[2] || '.cache');
const root = path.join(__dirname, '..', 'src', 'data');

if (!process.argv[2]) {
  fs.rmSync(cache, { recursive: true, force: true });
  execFileSync(process.execPath, [path.join(__dirname, 'download.js'), cache], { stdio: 'inherit' });
}
const date = (n) => String(n).replace(/^(\d{4})(\d\d)(\d\d)$/, '$3.$2.$1');
const STAN = /name="Stan" content="([^"]*)"/;
const entries = [];
fs.mkdirSync(path.join(root, 'laws'), { recursive: true });
for (const item of require('./catalog.json')) {
  const id = slug(item.nreg);
  const card = JSON.parse(fs.readFileSync(path.join(cache, id + '.json'), 'utf8'));
  const html = fs.readFileSync(path.join(cache, id + '.html'), 'utf8');
  const status = html.match(STAN)?.[1] ?? '';
  // Акт, що втратив чинність, не потрапляє в додаток непомітно
  if (!/^Чинний/.test(status)) { console.error(`ПРОПУЩЕНО ${item.nreg}: ${status || 'стан невідомий'}`); process.exitCode = 1; continue; }
  const body = sectionsOf(blocksOf(html));
  if (item.attach) {
    const name = html.match(/href="!(f\d+n\d+\.docx?)"/)[1];
    execFileSync('soffice', ['--headless', '--convert-to', 'txt:Text (encoded):UTF8', '--outdir', cache, path.join(cache, name)], { stdio: 'ignore' });
    const text = fs.readFileSync(path.join(cache, name.replace(/\.docx?$/, '.txt')), 'utf8');
    body.push({ id: 'file', title: item.short, blocks: fromText(text) });
  }
  const meta = { id, nreg: item.nreg, cat: item.cat, short: item.short, title: card.nazva, num: String(card.orgnum), date: date(card.orgdat), edition: date(card.datred), status, sections: body.length, ...(item.attach && { attach: true }) };
  fs.writeFileSync(path.join(root, 'laws', id + '.json'), JSON.stringify(body));
  entries.push(meta);
}
const keep = new Set(entries.map((m) => m.id + '.json'));
for (const f of fs.readdirSync(path.join(root, 'laws'))) if (!keep.has(f)) fs.rmSync(path.join(root, 'laws', f));
const at = fs.statSync(path.join(cache, slug('2768-14') + '.html')).mtime.toLocaleDateString('uk-UA', { timeZone: 'Europe/Kyiv' });
writeIndex(entries, at);
console.log(`Готово: ${entries.length} актів`);
