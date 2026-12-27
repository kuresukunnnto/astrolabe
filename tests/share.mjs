// 一括設定が、6つの本物のアプリの計画に正しく入るかを確かめる(リポジトリが手元にあるときだけ)
// 使い方: node tests/share.mjs <math> <hist> <eng> <jpn> <sci> <info>
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { ok, done, mem } from './load.mjs';
globalThis.window = globalThis; const st = await import('../js/core/store.js'), ap = await import('../js/core/apps.js'), sh = await import('../js/core/share.js'), pl = await import('../js/core/plan.js'), { UNIV } = await import('../js/data/univ.js');
const y = pl.examYear(st.addDays(st.today(), 400)), K = 'astrolabe-share-v1', wait = () => new Promise(r => setTimeout(r, 3)); st.setting('exam', `${y}-02-25`); st.setting('subs', { hist: ['w', 'g'], sci: ['b'] }); st.setting('share', 1);
const goal = st.put('goals', { name: UNIV.find(u => u[0] === 'todai-l')[1], tg: 'todai-l', date: `${y}-02-25`, ct: { math: 1 }, ctTo: 1, ni: { math: 1, eng: 1, jpn: 1, hist: 1 }, line: 0 }); sh.publish(true);
const A = {}, ids = ['math', 'hist', 'eng', 'jpn', 'sci', 'info'];
for (const [i, id] of ids.entries()) {
  const d = path.resolve(process.argv[2 + i]), im = f => import(pathToFileURL(path.join(d, f)).href); if (id === 'hist') for (const f of ['quiz-data.js', 'quiz-know.js', 'quiz-east.js', 'quiz-am.js', 'quiz-ron.js']) vm.runInThisContext(fs.readFileSync(path.join(d, f), 'utf8'), f);
  const a = A[id] = { s: await im('js/core/store.js'), h: await im('js/core/share.js'), p: await im('js/core/plan.js') }, P = () => a.s.state().plan, date = () => P().date || P().cfg.exam, name = () => P().name || P().cfg.school, want = () => sh.dateFor(id);
  // 計画がないとき
  ok(sh.status(id)[0] === 'wait', id + ' 反映の前'); ok(a.h.pull() && P() && date() === want() && P().auto, `${id} 計画ができる`); ok(!a.h.pull(), id + ' 2回目は何もしない'); ok(sh.status(id)[0] === 'ok', id + ' 設定ずみ'); ok(a.h.news() && a.h.news().was === null, id + ' 知らせ');
  ok(id === 'math' ? P().cfg.tg[0] === 'todai-l' && P().cfg.tier === 'u4' : ['sci', 'info'].includes(id) ? name() === '共通テスト' : name() === goal.name, id + ' 名前'); if (id === 'hist') ok(P().subs.join() === 'w,g' && P().essay, '科目と論述'); if (id === 'sci') ok(P().subs.join() === 'b', '理科の科目'); if (id === 'eng') ok(P().essay && P().niji && P().ct === pl.ctOf(), '英語の二次と共通テスト');
  const T = id === 'math' ? a.p.status(P()).all : a.p.tasks(P()); ok(T.length, id + ' 課題が出る');
  // 進めたあとで、日程と名前が変わる
  const keep = JSON.stringify(a.s.state().skills); a.s.planDone(T[0].id); await wait(); st.put('goals', { ...st.find('goals', goal.id), date: `${y}-02-26` }); st.setting('ctd', `${y}-01-21`); ok(a.h.pull() && date() === want(), id + ' 日程の変更'); ok(P().done[T[0].id], id + ' 進み具合が残る'); ok(JSON.stringify(a.s.state().skills) === keep, id + ' 学習記録は同じ'); if (id === 'math') ok(a.p.ctOf(P().cfg) === `${y}-01-21` && a.p.exams(P().cfg).list.some(x => x.ct && x.d === `${y}-01-21`), '数学の共通テストの日');
  a.h.undo(); ok(date() !== want() && P().done[T[0].id] && !a.h.news(), id + ' もとに戻す'); ok(!a.h.pull() && sh.status(id)[0] === 'own', id + ' 戻したら、次の変更まで変えない');
  // アプリの中で作り直した計画は、次に設定が変わるまでそのまま
  const own = JSON.parse(JSON.stringify(P())); delete own.sh; delete own.auto; if (own.cfg) own.cfg.exam = `${y}-03-01`; else own.date = `${y}-03-01`; a.s.setPlan(own); ok(!a.h.pull() && date() === `${y}-03-01`, id + ' 自分で変えた日が残る');
  await wait(); st.setting('ctd', ''); st.put('goals', { ...st.find('goals', goal.id), date: `${y}-02-25` }); ok(a.h.pull() && date() === want(), id + ' 次の変更は入る');
  // 消した計画は、勝手に作り直さない
  a.s.setPlan(null); ok(!a.h.pull() && !P(), id + ' 消したまま');
  // 自動でできただけの計画は、バックアップの計画に勝たない
  const b = { app: ap.APP[id].app, data: { v: 1, plan: { ...own, ...(own.date ? { date: `${y}-03-01` } : {}), sh: 0, t: 5, done: { 'u:x': 1 } }, settings: {} } }; await wait(); sh.publish(true); ok(a.h.pull() && P().auto, id + ' 作り直し'); a.s.importJSON(JSON.stringify(b)); ok(P().done['u:x'], id + ' バックアップの計画が残る'); ok(a.h.pull() && date() === want() && (id === 'math' || P().done['u:x']), id + ' そのあと日程がそろう');
  // こわれた設定、使わない教科、過ぎた日
  const good = mem[K]; for (const bad of ['{', 'null', '{"v":2}', '{"v":1,"t":9e15}', '{"v":1,"t":9e15,"exam":"x","on":3}', `{"v":1,"t":9e15,"exam":"${y}-02-25","on":["none"]}`, `{"v":1,"t":9e15,"exam":"2020-02-25","on":["${id}"]}`]) { mem[K] = bad; ok(!a.h.pull(), id + ' 反映しない ' + bad); } mem[K] = good;
}
// 高校受験の計画には手を入れない。科目がわからないうちは、地歴と理科の計画を作らない
{ const m = A.math; m.s.setPlan(m.p.make({ goal: 'hs', school: '', tier: 'h2', stage: '中3', level: 1, exam: `${y}-02-14`, learned: [], days: [1, 2, 3], wd: 60, hol: 60, pace: 'free' })); await wait(); sh.publish(true); ok(!m.h.pull() && m.s.state().plan.cfg.goal === 'hs' && sh.status('math')[0] === 'no', '高校受験の計画'); }
st.setting('subs', { hist: [], sci: [] }); for (const id of ['hist', 'sci']) { A[id].s.reset(); ok(!A[id].h.pull() && sh.status(id)[0] === 'no', id + ' 科目が未定'); }
// 一覧にない志望校
{ const m = A.math; m.s.reset(); st.put('goals', { ...st.find('goals', goal.id), name: '早稲田大学 文学部', tg: '', date: `${y}-02-17` }); ok(m.h.pull() && !m.s.state().plan.cfg.tg.length && m.s.state().plan.cfg.tier === 'u3' && m.s.state().plan.cfg.school === '早稲田大学 文学部' && m.p.need(m.s.state().plan.cfg).ct, '一覧にない学部'); }
// 候補の一覧が、Lemma 数学と同じ
{ const { DEPTS } = await import(pathToFileURL(path.resolve(process.argv[2], 'js/data/univ.js')).href); ok(JSON.stringify(DEPTS.map(d => [d.id, d.full, d.date || ''])) === JSON.stringify(UNIV.map(u => u.slice(0, 3))), '候補が古い: node tools/univ.mjs で作り直す'); }
done('一括設定');
