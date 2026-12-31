// npm run update-laws: звіряє кожен акт із порталом і замінює лише змінені.
const fs = require('fs');
const path = require('path');
const { checkAct } = require('../src/lib/check');
const { record } = require('./changes');
const { readIndex, writeIndex, readBody, writeBody } = require('./data-files');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'OpenData' }, signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (i === 2) throw e;
      await sleep(5000 * (i + 1));
    }
  }
}

(async () => {
  const { metas, fetchedAt } = readIndex();
  let failed = 0, changed = 0;
  const news = []; // для scripts/notify.js
  for (let i = 0; i < metas.length; i++) {
    const meta = metas[i];
    try {
      const found = await checkAct(meta, () => readBody(meta.id), get);
      if (found) {
        let compared;
        if (found.body) {
          const oldBody = readBody(meta.id);
          writeBody(meta.id, found.body);
          // Збій порівняння не заважає оновити сам текст
          try {
            compared = await record({ id: meta.id, from: meta.edition, to: found.meta.edition, oldBody, newBody: found.body, basis: found.basis, get });
          } catch (e) { console.error(`Не порівняно ${meta.nreg}: ${e.message}`); }
        }
        metas[i] = { ...found.meta, updatedAt: Date.now() };
        changed++;
        news.push({ id: meta.id, short: meta.short, edition: found.meta.edition, newer: found.meta.newer, active: /^Чинний/.test(found.meta.status),
          compared: !!compared, laws: compared?.laws.map((l) => l.num) ?? [], count: compared?.sections.length ?? 0 });
        console.log(`ОНОВЛЕНО ${meta.nreg}: ${found.meta.status}, ${found.meta.newer ? 'є новіша редакція ' + found.meta.newer : 'редакція ' + found.meta.edition}`);
      }
    } catch (e) {
      failed++;
      console.error(`ПОМИЛКА ${meta.nreg}: ${e.message}`);
      // Портал недоступний: далі пробувати немає сенсу
      if (failed === 3 && i === 2) break;
    }
    await sleep(500);
  }
  if (changed) writeIndex(metas, fetchedAt);
  fs.writeFileSync(path.join(__dirname, '..', '.news.json'), JSON.stringify(news));
  // Час звірки змінюється лише тоді, коли перевірено всі акти
  if (!failed) {
    const dir = path.join(__dirname, '..', 'public');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'checked.json'), JSON.stringify({ at: new Date().toISOString() }) + '\n');
  }
  console.log(`Змінено: ${changed}, помилок: ${failed}`);
  if (failed) process.exitCode = 1;
})();
