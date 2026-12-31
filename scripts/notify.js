// Надсилає сповіщення про зміни, які знайшов update-laws.js. З параметром --test надсилає пробне.
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');
const file = path.join(__dirname, '..', '.news.json');
const SITE = 'https://kuzbyt77-lab.github.io/zemelne-pravo/';

function messageOf(news) {
  if (news.length > 1) return { title: `Змінено актів: ${news.length}`, body: news.map((n) => n.short).join('; ').slice(0, 300), url: '?new=1' };
  const [n] = news;
  if (!n.active) return { title: 'Акт більше не є чинним', body: n.short, url: `law/${n.id}?new=1` };
  if (n.newer) return { title: 'Є нова редакція акта', body: `${n.short}, від ${n.newer}`, url: `law/${n.id}?new=1` };
  const why = [n.laws.length && `Підстава: № ${n.laws.join(', № ')}`, n.count && `Змінено статей і розділів: ${n.count}`].filter(Boolean);
  return { title: `Змінено: ${n.short}`, body: [`Редакція від ${n.edition}`, ...why].join('. '), url: `law/${n.id}${n.compared ? '/changes' : ''}?new=${n.edition}` };
}

// Код створює src/lib/push.ts на пристрої
function requestOf(code, message) {
  const { endpoint, keys, pub, key } = JSON.parse(Buffer.from(code, 'base64url').toString('utf8'));
  return [{ endpoint, keys }, JSON.stringify(message), {
    vapidDetails: { subject: SITE, publicKey: pub, privateKey: key }, TTL: 3 * 24 * 3600, urgency: 'high', timeout: 30000,
  }];
}

async function main() {
  const test = process.argv.includes('--test');
  const news = !test && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  if (!test && !news.length) return console.log('Змін немає, сповіщати нема про що');
  const codes = [process.env.PUSH_CODE, process.env.PUSH_CODE_2].map((c) => c?.trim()).filter(Boolean);
  if (!codes.length) {
    if (test) throw new Error('Немає секрету PUSH_CODE');
    return console.log('Сповіщення не налаштовано');
  }
  const message = test ? { title: 'Сповіщення працюють', body: 'Так ви дізнаватиметеся про зміни в законах.', url: '' } : messageOf(news);
  for (const code of codes) {
    try {
      const { statusCode } = await webpush.sendNotification(...requestOf(code, message));
      console.log('Надіслано:', statusCode);
    } catch (e) {
      process.exitCode = 1;
      // Адресу пристрою в журнал не пишемо: він публічний
      console.error(e.statusCode === 404 || e.statusCode === 410
        ? 'Підписка більше не діє: увімкніть сповіщення в додатку знову й оновіть секрет PUSH_CODE'
        : `Не надіслано: ${e.statusCode ?? e.code ?? e.name} ${String(e.body ?? '').slice(0, 200)}`);
    }
  }
}
if (require.main === module) main().catch((e) => { console.error(e.message.slice(0, 200)); process.exitCode = 1; });
module.exports = { messageOf, requestOf };
