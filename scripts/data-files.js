// Читання й запис src/data
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'src', 'data');

function writeIndex(metas, fetchedAt) {
  const rows = metas.map((m) => `  { meta: ${JSON.stringify(m)}, load: () => require('./laws/${m.id}.json') },`);
  fs.writeFileSync(path.join(root, 'index.ts'), `// Файл створюють scripts/fetch-laws.js і scripts/update-laws.js
import type { LawMeta, Section } from '../lib/laws';

export const fetchedAt = '${fetchedAt}';
export const index: { meta: LawMeta; load: () => Section[] }[] = [
${rows.join('\n')}
];
`);
}
function readIndex() {
  const src = fs.readFileSync(path.join(root, 'index.ts'), 'utf8');
  return {
    fetchedAt: src.match(/fetchedAt = '([^']*)'/)[1],
    metas: [...src.matchAll(/^  \{ meta: (\{.*\}), load: /gm)].map((m) => JSON.parse(m[1])),
  };
}
const file = (id) => path.join(root, 'laws', id + '.json');
const readBody = (id) => JSON.parse(fs.readFileSync(file(id), 'utf8'));
const writeBody = (id, body) => fs.writeFileSync(file(id), JSON.stringify(body));

module.exports = { writeIndex, readIndex, readBody, writeBody };
