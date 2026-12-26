import fs from 'node:fs'; import { ROOT, mem, ok, done } from './load.mjs';
const st = await import('../js/core/store.js'), ap = await import('../js/core/apps.js'), pl = await import('../js/core/plan.js'), sc = await import('../js/core/score.js');
const D = st.today(), S = () => st.state(), now = Date.now();
// 記録がないとき
for (const a of ap.APPS) { const x = ap.summary(a.id); ok(!x.has && !x.due && !x.m && x.total > 5, a.id + ' 空'); ok(ap.nextUnit(a.id), a.id + ' 次の単元'); ok(!ap.weak(a.id).length, a.id + ' 弱点なし'); ok(sc.verdict(a.id)[2] === 'none', a.id + ' 比較なし'); }
ok(pl.legs().length === 0 && pl.events().length === 0 && pl.tasks().list.length > 0, '本番の日がなくても動く'); ok(ap.streak() === 0, '連続0');
// こわれた記録
for (const bad of ['{', 'null', '[]', '{"v":2}', '{"v":1}', '{"v":1,"skills":[],"wrong":null,"mocks":{},"days":5,"miss":3}']) { mem['moreira-v1'] = bad; ap.summary('math'); ap.weak('math'); ap.appMocks('math'); ap.due('math'); ok(mem['moreira-v1'] === bad, '読むだけ: ' + bad); }
// 日付
ok(pl.ctDate(2027) === '2027-01-16' && pl.ctDate(2026) === '2026-01-17' && pl.ctDate(2028) === '2028-01-15', '共通テストの日'); ok(st.monday('2026-12-27') === '2026-12-21', '月曜'); ok(st.addDays('2028-02-28', 2) === '2028-03-01', 'うるう年'); ok(!st.isDate('2026-02-30'), '日付の検査');
// 航路
for (const e of ['2027-02-25', '2028-02-25', '2030-02-25', '2027-01-16', '2026-12-31', '2031-03-12']) for (const ct of [true, false]) { const L = pl.legs({ exam: e, ct }); ok(L.at(-1).to === e, '最後の区間が本番で終わる ' + e); L.forEach((x, i) => { ok(!i || x.from === st.addDays(L[i - 1].to, 1), `区間がつながる ${e} ${x.name}`); ok(!i || x.from <= x.to, `区間の向き ${e} ${x.name}`); }); }
ok(pl.legNow('2026-12-27', { exam: '2030-02-25', ct: true }).name === '中学範囲を固める', '3年前'); ok(pl.legNow('2027-04-01', { exam: '2030-02-25', ct: true }).name.startsWith('高1'), '高1'); ok(pl.legNow('2029-12-20', { exam: '2030-02-25', ct: true }).name === '共通テスト直前', '共テ直前');
// 割りふり
st.setting('exam', '2030-02-25');
for (const mins of [[90, 60, 60, 60, 60, 60, 90], [0, 0, 0, 0, 0, 0, 0], [600, 25, 45, 15, 120, 0, 300], [10, 10, 10, 10, 10, 10, 10]]) {
  st.setting('mins', mins); const W = pl.week(); ok(JSON.stringify(W) === JSON.stringify(pl.week()), '毎回同じ'); W.forEach(x => { const t = x.items.reduce((a, i) => a + i.min, 0); ok(t === x.cap || x.cap < 10, `時間を使い切る ${x.cap} ${t}`); ok(x.items.length <= (x.cap > 360 ? 6 : 4), '1日4教科まで ' + x.items.length); ok(new Set(x.items.map(i => i.id)).size === x.items.length, '重なりなし'); });
}
st.setting('mins', [180, 120, 120, 120, 120, 120, 180]); { const w = pl.weights(), sum = Object.values(w).reduce((a, b) => a + b, 0), g = {}; pl.week().forEach(x => x.items.forEach(i => { g[i.id] = (g[i.id] || 0) + i.min; })); for (const k in w) ok(Math.abs((g[k] || 0) - 960 * w[k] / sum) <= 60, `配分どおり ${k} ${g[k] || 0} / ${Math.round(960 * w[k] / sum)}`); }
st.setting('on', ['eng']); ok(pl.week().every(x => x.items.every(i => i.id === 'eng')), '1教科だけ'); st.setting('on', ap.APPS.map(a => a.id));
S().off[D] = 1; ok(pl.tasks().list.length === 0 && pl.tasks().off, 'おやすみ'); delete S().off[D];
// 教材
const b = st.put('books', { name: '教材', s: 'eng', unit: 'ページ', total: 300, done: 0, by: st.addDays(D, 99) }); ok(pl.bookToday(b).n === 3, '1日3ページ'); st.bookTo(b.id, 2); ok(!pl.bookToday(b).ok && pl.bookToday(b).to === 3, '途中'); st.bookTo(b.id, 5); ok(pl.bookToday(b).ok && pl.bookToday(b).to === 3, '終わった日は目標が動かない'); ok(pl.bookToday(b, st.addDays(D, 1)).from === 5, '翌日は続きから'); st.bookTo(b.id, 999); ok(b.done === 300, '上限');
// 模試
ok(sc.pick({ rows: [{ s: 'er', score: '80', max: '100' }, { s: 'el', score: 70, max: 100, dev: '60' }] }, 'eng').pct === 75, '合計'); ok(sc.pick({ rows: [{ s: 'en', score: 100, max: 200 }, { s: 'er', score: 90, max: 100 }] }, 'eng').pct === 50, '全体の行を優先'); ok(sc.pick({ rows: [{ s: 'er', score: '', max: 100, dev: '' }] }, 'eng') === null, '空の行');
const M = (date, org, type, rows) => st.put('mocks', { name: org + date, date, org, type, rows });
M('2026-05-01', '駿台', 'mark', [{ s: 'ma1', score: 50, max: 100, dev: 50 }]); M('2026-08-01', 'ベネッセ 進研', 'mark', [{ s: 'ma1', score: 60, max: 100, dev: 65 }]); M('2026-10-01', '駿台', 'mark', [{ s: 'ma1', score: 60, max: 100, dev: 54 }]); ok(sc.trend('math').diff === 4, '同じ主催どうしで比べる');
mem['moreira-v1'] = JSON.stringify({ v: 1, skills: {}, wrong: {}, days: {}, mocks: [{ t: now, name: '共テ型 数学I・A 第1回', score: 80, max: 100 }, { t: now - 5, name: '東大文系型', score: 20, max: 80 }, { t: now - 9, name: '数学I・A', score: 100, max: 100 }] });
ok(sc.compare('math').gap === 20 && sc.verdict('math')[2] === 'hi', '差20 ' + sc.compare('math').gap); ok(ap.appMocks('math').map(m => m.kind).join() === 'part,ni,ct', '種類 ' + ap.appMocks('math').map(m => m.kind));
const K = (id, name, x = {}) => ap.classify(id, { t: now, name, score: 1, max: 100, ...x }).kind + ap.classify(id, { t: now, name, score: 1, max: 100, ...x }).s;
for (const [id, name, e, x] of [['jpn', '共通テスト 本番型 第1回', 'ctjp'], ['jpn', '共通テスト 本番型 組みかえ', 'ctjp'], ['jpn', '共通テスト 短縮版', 'part'], ['eng', '共通テスト リーディング 第1回', 'cter'], ['eng', '共通テスト型 読解', 'part'], ['eng', '東大型 120分', 'nien'], ['jpn', '共通テスト型', 'part'], ['jpn', '東大型(文科)', 'nijp'], ['hist', '歴史総合、世界史探究 第2回', 'ctw'], ['hist', '世界史 総合', 'part'], ['hist', '公共、政治・経済 第1回', 'ctc'], ['sci', '共通テスト型 生物基礎+化学基礎', 'ctsc'], ['sci', '共通テスト型 生物基礎', 'ctsb'], ['sci', '生物基礎 第1問', 'part'], ['info', '共通テスト型 第1回', 'ctin', { full: 1 }], ['info', '第1問だけ', 'part', { full: 0 }]]) ok(K(id, name, x) === e, `${id} ${name} ${K(id, name, x)}`);
// 得点見こみ
const flat = v => () => ({ v, by: 'self' }), F = sc.FORMS.todai, g = { ct: F[1], ctTo: F[2], ni: F[3], line: 350 }, p = sc.project(g, flat(50)); ok(p.full === 550 && p.now === 275 && p.need === 75, '東大の合計 ' + p.full + ' ' + p.now); ok(Math.abs(p.ct + p.ni - p.now) < 1e-9, '内わけ'); ok(sc.project(g, flat(100)).up.length === 0, '満点なら伸びなし'); ok(sc.project({ ct: {}, ni: {} }, flat(50)).full === 0, '空の配点'); ok(sc.project({ ct: sc.CT, ctTo: 0, ni: {} }, flat(50)).full === 1000, '換算なし');
// 合わせる・消す
const A = JSON.parse(JSON.stringify(S())), id = A.mocks[0].id; A.log['2026-01-01'] = { math: 600 }; st.addLog('2026-01-01', 'math', 300); st.drop('mocks', id); st.restore(A); ok(!st.find('mocks', id), '消したものは戻らない'); ok(S().log['2026-01-01'].math === 600, '時間は長い方'); ok(S().mocks.length === 2, '重ならない');
// 復元は、記録がない端末だけ
ok(!ap.restoreApp('math', '{"v":1}') && ap.restoreApp('sci', '{"v":1,"days":{}}') && mem['prism-rika-v1'], '復元'); ok(JSON.parse(ap.appFile('sci', mem['prism-rika-v1'])).app === 'prism-rika', 'アプリ用の形');
// 道具
const kt = await import('../js/core/kit.js'), bk = await import('../js/data/books.js'); {
  const D = st.today(), x = kt.addNote({ s: 'math', book: '本', q: '1番' }); ok(x.due === st.addDays(D, 1) && !kt.dueNotes().length && kt.dueNotes(st.addDays(D, 1)).length === 1, '次の日に出る');
  let d = D; for (const g of kt.GAP.slice(1)) { d = st.addDays(d, 9); ok(kt.review(x.id, true, d).due === st.addDays(d, g), '間があく ' + g); } ok(kt.review(x.id, false, d).due === st.addDays(d, 1), 'もどる'); for (let i = 0; i < kt.GAP.length; i++) kt.review(x.id, true, d); ok(st.find('notes', x.id).due === '' && !kt.dueNotes('2099-01-01').length, '卒業');
  const P = (uni, year, s, score, date) => st.put('past', { uni, year, s, score, max: 100, date }); P('A', '2023', 'eng', 40, '2026-01-01'); P('A', '2023', 'eng', 60, '2026-02-01'); P('A', '2024', 'math', 50, '2026-02-01'); const T = kt.pastTable()[0]; ok(T.years[0][0] === '2024' && T.years[1][1].eng.n === 2 && T.years[1][1].eng.pct === 60 && T.years[1][1].eng.first === 40, '過去問の表');
  const L = [{ name: 'A', kind: 'sh', exam: '2027-02-10', pay: '2027-02-20', ent: 200000, fee: 35000, sent: 1 }, { name: 'B', kind: 'sh', exam: '2027-02-10', close: '2027-01-10', fee: 35000 }, { name: 'C', kind: 'sh', exam: '2027-02-11' }, { name: 'D', kind: 'sh', exam: '2027-02-12' }, { name: 'E', kind: 'ko', exam: '2027-02-25', result: '2027-03-10' }], W = kt.warnings(L, '2027-01-01').map(w => w[0]).join(); ok(W === 'due,hit,run,pay', '気をつけること ' + W); ok(kt.cost(L).fee === 70000, '費用'); ok(!kt.warnings([], D).length, '空の表');
  const ev0 = pl.events().length; const a = st.put('apply', { name: 'Z大', kind: 'sh', close: '2027-01-10', exam: '2027-02-01', result: '2027-02-08', pay: '2027-02-15' }); ok(pl.events().length === ev0 + 4 && !pl.events().some(e => !e.date), '予定に入る'); st.put('apply', { ...a, sent: true }); ok(pl.events().length === ev0 + 3, '出願したら締切は消える'); st.drop('apply', a.id);
  const c = kt.ics([{ name: '長い名前,'.repeat(12), date: '2027-02-28' }], new Date(0)); ok(c.includes('DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301') && c.split('\r\n').every(l => Buffer.byteLength(l) <= 75) && c.replace(/\r\n /g, '').includes('長い名前\\,長い'), 'カレンダー');
  st.startTimer('eng', { goal: 25, brk: 5 }); S().timer.t0 -= 3 * 3600e3; ok(st.stopTimer() === 1500, '決めた時間まで'); st.startTimer('', { goal: 5, rest: 1 }); S().timer.t0 -= 100e3; ok(st.stopTimer() === 0 && !S().timer && !Object.values(S().log).some(x => '' in x), '休けいは数えない');
  const ids = new Set(); for (const b of bk.BOOKS) { ok(!ids.has(b.id), '本の id ' + b.id); ids.add(b.id); ok(b.name && b.ed && b.pub && b.use && /^https:/.test(b.url) && bk.STAGE[b.st] && ap.APP[b.s] && b.leg[0] <= b.leg[1] && b.leg[1] <= 6 && b.n >= 0 && b.unit, '本 ' + b.id); if (b.ln) ok(ap.LINES[b.s][b.ln], '科目 ' + b.id); } for (const b of bk.BOOKS) if (b.or) ok(ids.has(b.or), 'or ' + b.id); for (const a of ap.APPS) { ok(bk.COVER[a.id] && kt.booksOf(a.id, []).length, a.id + 'の本'); }
  for (const l of pl.legs({ exam: '2030-02-25', ct: true })) ok(kt.legIndex(l) >= 0, '時期 ' + l.name); ok(kt.booksOf('hist', ['w']).every(b => !b.ln || b.ln === 'w'), '科目でしぼる'); ok(kt.owned(bk.BOOKS.find(b => b.id === 'e-tep'), [{ s: 'eng', name: '鉄壁' }]) && !kt.owned(bk.BOOKS.find(b => b.id === 'm-ki2'), [{ s: 'math', name: '数学I・A 基礎問題精講' }]), '持っている本');
  const old = JSON.parse(JSON.stringify(S())); for (const k of ['notes', 'past', 'apply', 'bag']) delete old[k]; const M2 = st.merge(old, S()); ok(M2.notes.length === S().notes.length && M2.past.length === 3 && Array.isArray(M2.apply), '前の版の記録と合わせる');
}
// 公開の準備
const sw = fs.readFileSync(ROOT + 'sw.js', 'utf8'), walk = d => fs.readdirSync(ROOT + d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(d + '/' + f.name) : f.name.endsWith('.js') ? [d + '/' + f.name] : []); for (const f of walk('js')) ok(sw.includes(`"${f}"`), 'sw.js に足す: ' + f);
ok(fs.readFileSync(ROOT + 'js/ui/update.js', 'utf8').includes(`'${JSON.parse(fs.readFileSync(ROOT + 'version.json')).v}'`), '版の番号をそろえる'); ok(JSON.parse(fs.readFileSync(ROOT + 'manifest.webmanifest')).id === '/astrolabe/', 'manifest の id');
const own = walk('js').filter(f => f !== 'js/core/store.js').map(f => [f, fs.readFileSync(ROOT + f, 'utf8')]); for (const [f, t] of own) ok((t.match(/localStorage\.(setItem|removeItem|clear)/g) || []).length === (f === 'js/core/apps.js' ? 1 : 0), 'ほかのアプリの記録に書かない: ' + f);
done('計画・模試・読みとり');
