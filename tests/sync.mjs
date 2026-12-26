// 各アプリの本物の計算と、Astrolabe の読みとりが同じになるかを確かめる(リポジトリが手元にあるときだけ)
// 使い方: node tests/sync.mjs <math> <hist> <eng> <jpn> <sci> <info>
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { ok, done, mem } from './load.mjs';
globalThis.window = globalThis; const ap = await import('../js/core/apps.js'), ids = ['math', 'hist', 'eng', 'jpn', 'sci', 'info'];
for (const [i, id] of ids.entries()) {
  const d = path.resolve(process.argv[2 + i]); if (id === 'hist') for (const f of ['quiz-data.js', 'quiz-know.js', 'quiz-east.js', 'quiz-am.js', 'quiz-ron.js']) vm.runInThisContext(fs.readFileSync(path.join(d, f), 'utf8'), f);
  const b = await import(pathToFileURL(path.join(d, 'js/core/bank.js')).href), s = await import(pathToFileURL(path.join(d, 'js/core/store.js')).href), U = [...(b.CHU || []), ...b.UNITS]; let r = 7; const rnd = n => (r = (r * 48271) % 2147483647) % n;
  for (const u of U) if (rnd(3)) for (const g of u.gens) if (rnd(3)) for (let k = 0; k < 3; k++) s.record(u.id + '.' + g.id, [0, .5, 1, 1][rnd(4)], { seed: rnd(g.count || 1) * 1000 + 1, sec: 20 });
  s.addMock({ name: 'x', score: 50, max: 100, sec: 60 }); ok(mem[ap.APP[id].key], id + ' のキー'); ok(U.length === ap.UNITS[id].length, id + ' の単元の数');
  for (const u of U) { const a = s.mastery(u), c = ap.UNIT[id + ':' + u.id] && ap.mastery(ap.UNIT[id + ':' + u.id]); ok(c && Math.abs(a.m - c.m) < 1e-9, `${id} ${u.id} ${a.m} ${c?.m}`); }
  const w = s.wrongList().length + s.dueSkills().length; ok(ap.due(id) === w, `${id} 復習 ${ap.due(id)} ${w}`); ok(ap.dayOf(id).n > 0 && ap.dayOf(id).sec > 0 && ap.appMocks(id).length === 1, id + ' 日と模試');
}
done('本物のアプリとの一致');
