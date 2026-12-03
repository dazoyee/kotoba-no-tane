// img/ にある絵を sw.js のキャッシュ対象（ASSETS）に書きこむ
//   node tools/update-sw-assets.cjs
// 絵を足したり消したりしたら実行し、sw.js の CACHE の番号も上げること。
const { readFileSync, writeFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const list = [];
for (const dir of ['words', 'extra', 'ui']) {
  for (const name of readdirSync(join(root, 'img', dir)).sort()) {
    if (name.endsWith('.svg')) list.push(`  './img/${dir}/${name}',`);
  }
}

const file = join(root, 'sw.js');
const src = readFileSync(file, 'utf8');
const out = src.replace(
  /(\/\/ <img>\n)[\s\S]*?(  \/\/ <\/img>\n)/,
  (_, open, close) => `${open}${list.join('\n')}\n${close}`
);
if (out === src && !src.includes('// <img>')) throw new Error('sw.js に // <img> の目印がありません');
writeFileSync(file, out);
console.log(`sw.js: 絵 ${list.length} 点`);
