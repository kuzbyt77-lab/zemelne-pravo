// Записує в src/data/changes.json, чим нова редакція відрізняється від попередньої.
const fs = require('fs');
const path = require('path');
const { changesOf } = require('../src/lib/diff');
const { sortable } = require('../src/lib/check');
const file = path.join(__dirname, '..', 'src', 'data', 'changes.json');
const QUARTER = 92 * 24 * 3600 * 1000;
// Чи набрала редакція чинності протягом останніх трьох місяців
const recent = (d, now = Date.now()) => now - Date.parse(d.split('.').reverse().join('-')) < QUARTER;
const LIMIT = 300000; // повністю новий текст акта в порівнянні не покажеш

const read = () => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {});
const write = (all) => fs.writeFileSync(file, JSON.stringify(all, null, 1) + '\n');

// Назви законів, якими внесено зміни. Без них порівняння теж корисне, тому помилки не страшні.
async function lawsBehind(nregs, get) {
  const out = [];
  for (const nreg of nregs.slice(0, 10)) {
    try {
      const card = JSON.parse(await get(`https://data.rada.gov.ua/laws/card/${nreg.split('/').map(encodeURIComponent).join('/')}.json`));
      if (card.nreg === nreg && card.nazva) out.push({ nreg, num: String(card.orgnum), title: card.nazva });
    } catch (e) { console.error(`Немає картки ${nreg}: ${e.message}`); }
  }
  return out;
}

async function record({ id, from, to, oldBody, newBody, basis = [], get, now = Date.now() }) {
  // Перебудовану таблицю на тисячу рядків показуємо лише з початку
  let sections = changesOf(oldBody, newBody).map((s) => (s.parts.length > 150 ? { ...s, parts: s.parts.slice(0, 60), cut: true } : s));
  if (JSON.stringify(sections).length > LIMIT) sections = sections.map((s) => ({ ...s, parts: [], cut: true }));
  const entry = { from, to, at: now, laws: await lawsBehind(basis, get), sections };
  const all = read();
  // Останнє порівняння лишається завжди, попередні ще три місяці
  all[id] = [entry, ...(all[id] ?? []).filter((e) => e.to !== to && recent(e.to, now))]
    .sort((a, b) => sortable(b.to).localeCompare(sortable(a.to)));
  write(all);
  return entry;
}

module.exports = { record, recent };
