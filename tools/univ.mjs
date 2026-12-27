// 志望校の候補の一覧を、Lemma 数学の js/data/univ.js から作り直す。使い方: node tools/univ.mjs ../moreira
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const U = await import(pathToFileURL(path.resolve(process.argv[2], 'js/data/univ.js')).href);
fs.writeFileSync(new URL('../js/data/univ.js', import.meta.url), `// 志望校の候補。Lemma 数学の一覧から作ったもの(tools/univ.mjs)。直接は直さない
export const YEAR = ${U.YEAR};
/** [Lemma での id, 名前, 試験日(月-日。わからなければ空), 共通テストを使うか, さがす言葉] */
export const UNIV = [
${U.DEPTS.map(d => '  ' + JSON.stringify([d.id, d.full, d.date || '', d.ct ? 1 : 0, U.UNIV[d.u][2]])).join(',\n')}
];
`);
