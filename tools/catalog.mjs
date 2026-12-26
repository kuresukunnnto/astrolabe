// 各アプリの教材から、単元の一覧(js/data/catalog.js)を作る。教材に単元が増えたら、これを動かしてから公開する。
// 使い方: node tools/catalog.mjs <math> <hist> <eng> <jpn> <sci> <info>   (それぞれのリポジトリを置いたフォルダ)
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const IDS = ['math', 'hist', 'eng', 'jpn', 'sci', 'info'], dirs = process.argv.slice(2);
if (dirs.length !== 6) { console.error('フォルダを6つ指定してください: ' + IDS.join(' ')); process.exit(1); }
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.window = globalThis;
// 段階 0=中学 1=高1 2=高2 3=共通テスト・標準 4=難関・二次。分けていない科目は 1
const STAGE = { 中1: 0, 中2: 0, 中3: 0, '中1・2': 0, 中学: 0, '数I・A': 1, 高1: 1, '数II・B・C': 2, 高2: 2, 共通テスト: 3, 標準: 3, 難関: 4, 二次: 4 };
const out = {};
for (const [i, id] of IDS.entries()) {
  const d = path.resolve(dirs[i]);
  if (id === 'hist') for (const f of ['quiz-data.js', 'quiz-know.js', 'quiz-east.js', 'quiz-am.js', 'quiz-ron.js']) vm.runInThisContext(fs.readFileSync(path.join(d, f), 'utf8'), f);
  const b = await import(pathToFileURL(path.join(d, 'js/core/bank.js')).href), byItem = id === 'eng' || id === 'jpn';
  const conv = (u, jr) => {
    const era = u.era || u.grade || '', st = jr || ((id === 'sci' || id === 'info') && u.line === 'j') ? 0 : STAGE[era] ?? 1;
    // byItem: 項目ごとの正誤で定着を測る [種類, 数]。それ以外: 基本・標準の種類だけで測る
    const g = byItem ? u.gens.map(g => [g.id, g.count]) : u.gens.filter(g => g.lv <= 2).map(g => g.id);
    return [u.id, u.name, u.line, jr ? '中学　' + era : era, st, g, ...(byItem && u.ess?.length ? [u.ess] : [])];
  };
  out[id] = { lines: b.LINES, units: [...(b.CHU || []).map(u => conv(u, true)), ...b.UNITS.map(u => conv(u, false))] };
}
fs.writeFileSync(new URL('../js/data/catalog.js', import.meta.url), '// tools/catalog.mjs が作るファイル。手で直さない\n// 単元: [id, 名前, 分野, まとまり, 段階, 定着を測る種類, 記述の課題]\nexport const CATALOG = {\n' + Object.entries(out).map(([k, v]) => `${k}: { lines: ${JSON.stringify(v.lines)}, units: [\n${v.units.map(u => JSON.stringify(u)).join(',\n')}\n] }`).join(',\n') + '\n};\n');
for (const [k, v] of Object.entries(out)) console.log(k, v.units.length + '単元');
