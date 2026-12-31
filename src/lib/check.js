// Порівнює акт у додатку з порталом. Мережеву функцію get передають ззовні.
const { blocksOf, sectionsOf } = require('./parse');

const API = 'https://data.rada.gov.ua/laws';
const ACTIVE = 5; // код стану «Чинний» у картці порталу
const date = (n) => String(n).replace(/^(\d{4})(\d\d)(\d\d)$/, '$3.$2.$1');
const sortable = (d) => d.split('.').reverse().join('');
const size = (body) => body.reduce((n, s) => n + s.title.length + s.blocks.reduce((k, b) => k + b.x.length, 0), 0);

// → null, якщо змін немає; { meta } без body, якщо текст у додатку лишається попереднім
async function checkAct(meta, oldBody, get) {
  const path = meta.nreg.split('/').map(encodeURIComponent).join('/');
  const card = JSON.parse(await get(`${API}/card/${path}.json`));
  if (card.nreg !== meta.nreg || !/^\d{8}$/.test(String(card.datred))) throw new Error('Неочікувана картка акта');
  const edition = date(card.datred);
  const latest = meta.newer ?? meta.edition;
  const active = card.status === ACTIVE;
  if (edition === latest && active === /^Чинний/.test(meta.status)) return null;

  const html = await get(`${API}/show/${path}`);
  const status = html.match(/name="Stan" content="([^"]*)"/)?.[1];
  const nreg = html.match(/name="Nreg" content="([^"]*)"/)?.[1];
  const shown = html.match(/Текст документа від (\d\d\.\d\d\.\d{4})/)?.[1];
  if (!status || nreg !== meta.nreg || shown !== edition) throw new Error('Картка й текст акта не збігаються');
  if (active !== /^Чинний/.test(status)) throw new Error('Невідомий стан акта');
  if (edition === latest) return { meta: { ...meta, status } };

  // Файл Word на телефоні не розібрати, тому лише повідомляємо про нову редакцію
  if (meta.attach) return { meta: { ...meta, status, newer: edition } };
  const body = sectionsOf(blocksOf(html));
  // Різке зменшення тексту означає, що сторінка змінила будову: старий текст не чіпаємо
  if (active && size(body) < size(oldBody()) * 0.6) return { meta: { ...meta, status, newer: edition } };
  if (!active && size(body) < 500) return { meta: { ...meta, status, newer: edition } };
  const { newer, ...rest } = meta;
  // Закони, що змінили акт після редакції, яка була в додатку
  const basis = [...new Set((card.eds ?? [])
    .filter((e) => String(e.datred) > sortable(meta.edition) && e.datred <= card.datred && e.pidstava)
    .flatMap((e) => String(e.pidstava).split(',').map((s) => s.trim())))];
  return { meta: { ...rest, title: card.nazva, edition, status, sections: body.length }, body, basis };
}

module.exports = { checkAct, sortable };
