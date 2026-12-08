import fs from 'node:fs';
import { deepCases, briefCases, repos, principles, profile } from '../node_modules/.cache/tsout/site.js';

const content = {
  version: 1,
  updatedAt: new Date().toISOString().slice(0, 19),
  profile,
  deepCases,
  briefCases: briefCases.map((item) => ({ ...item, shots: item.shots ?? [] })),
  repos,
  principles,
  meta: { goldLabelCount: 40 },
};

fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/content.json', `${JSON.stringify(content, null, 2)}\n`, 'utf8');

const bytes = fs.statSync('public/content.json').size;
console.log('content.json', bytes, 'bytes');
console.log('counts', content.deepCases.length, content.briefCases.length, content.repos.length, content.principles.length);
