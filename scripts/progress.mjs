import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

/** pnpm progress: rewrites the status table in PROGRESS.md from the lessons on disk. */
const cur = JSON.parse(fs.readFileSync('src/content/curriculum.json', 'utf8'));
const modules = cur.modules ?? cur.nodes;
const groups = new Map();
for (const m of modules) {
  const key = m.id.split('/').slice(0, 2).join('/');
  const g = groups.get(key) ?? { total: 0, done: 0, old: [], missing: [] };
  g.total++;
  const file = path.join('src/content/lessons', `${m.id}.mdx`);
  const slug = m.id.split('/').slice(2).join('/');
  if (!fs.existsSync(file)) g.missing.push(slug);
  else if (matter(fs.readFileSync(file, 'utf8')).data.provenance) g.done++;
  else g.old.push(slug);
  groups.set(key, g);
}
const rows = [...groups].map(([k, g]) => {
  const left = [g.old.length ? `rewrite: ${g.old.join(', ')}` : '', g.missing.length ? `write: ${g.missing.join(', ')}` : ''].filter(Boolean).join('; ');
  return `| ${k} | ${g.done}/${g.total} | ${left || 'done'} |`;
});
const done = [...groups.values()].reduce((n, g) => n + g.done, 0);
const table = `**${done} of ${modules.length} lessons meet the standard.**\n\n| Section | Done | Left |\n| --- | --- | --- |\n${rows.join('\n')}`;
const file = 'PROGRESS.md';
const text = fs.readFileSync(file, 'utf8');
fs.writeFileSync(file, text.replace(/(<!-- table -->)[\s\S]*(<!-- \/table -->)/, `$1\n${table}\n$2`));
console.log(`${done}/${modules.length} lessons done`);
