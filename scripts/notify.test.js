const test = require('node:test');
const assert = require('node:assert');
const { webcrypto: { subtle }, createECDH, randomBytes } = require('node:crypto');
const webpush = require('web-push');
const { messageOf, requestOf } = require('./notify');
const act = { id: '161-14', short: 'Про оренду землі', edition: '26.12.2026', active: true, compared: true, laws: ['4961-IX'], count: 1 };

test('повідомлення веде до потрібного екрана', () => {
  assert.deepEqual(messageOf([act]), { title: 'Змінено: Про оренду землі', body: 'Редакція від 26.12.2026. Підстава: № 4961-IX. Змінено статей і розділів: 1', url: 'law/161-14/changes?new=26.12.2026' });
  assert.equal(messageOf([{ ...act, active: false }]).url, 'law/161-14?new=1');
  assert.match(messageOf([{ ...act, newer: '01.02.2027' }]).body, /01\.02\.2027/);
  assert.equal(messageOf([act, act]).title, 'Змінено актів: 2');
});
test('код із пристрою дає правильно підписаний запит', async () => {
  // Так само ключі створює src/lib/push.ts
  const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = Buffer.from(await subtle.exportKey('raw', pair.publicKey)).toString('base64url');
  const { d } = await subtle.exportKey('jwk', pair.privateKey);
  const phone = createECDH('prime256v1'); phone.generateKeys();
  const keys = { p256dh: phone.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') };
  const code = Buffer.from(JSON.stringify({ endpoint: 'https://web.push.apple.com/abc', keys, pub, key: d })).toString('base64url');
  const r = await webpush.generateRequestDetails(...requestOf(code, { title: 'Є' }));
  const jwt = r.headers.Authorization.match(/t=([^,]+)/)[1];
  const [h, p, s] = jwt.split('.');
  assert.ok(await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, Buffer.from(s, 'base64url'), Buffer.from(`${h}.${p}`)));
  assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://web.push.apple.com');
  assert.equal(r.headers['Content-Encoding'], 'aes128gcm');
});
