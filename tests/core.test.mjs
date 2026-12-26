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
// 公開の準備
const sw = fs.readFileSync(ROOT + 'sw.js', 'utf8'), walk = d => fs.readdirSync(ROOT + d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(d + '/' + f.name) : f.name.endsWith('.js') ? [d + '/' + f.name] : []); for (const f of walk('js')) ok(sw.includes(`"${f}"`), 'sw.js に足す: ' + f);
ok(fs.readFileSync(ROOT + 'js/ui/update.js', 'utf8').includes(`'${JSON.parse(fs.readFileSync(ROOT + 'version.json')).v}'`), '版の番号をそろえる'); ok(JSON.parse(fs.readFileSync(ROOT + 'manifest.webmanifest')).id === '/astrolabe/', 'manifest の id');
const own = walk('js').filter(f => f !== 'js/core/store.js').map(f => [f, fs.readFileSync(ROOT + f, 'utf8')]); for (const [f, t] of own) ok((t.match(/localStorage\.(setItem|removeItem|clear)/g) || []).length === (f === 'js/core/apps.js' ? 1 : 0), 'ほかのアプリの記録に書かない: ' + f);
done('計画・模試・読みとり');
