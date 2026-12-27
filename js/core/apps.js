// 6つのアプリの記録を読む。ここでは絶対に書きこまない(復元だけは restoreApp で、記録がまだない端末に限る)
import { CATALOG } from '../data/catalog.js';
import { state, today, iso, addDays } from './store.js';
/** 並び順は教科の色の順。変えない */
export const APPS = [
  { id: 'math', subj: '数学', name: 'Lemma', full: 'Lemma 数学', path: 'Moreira', key: 'moreira-v1', app: 'moreira', ses: 'moreira-session', note: '例題・演習・二次の大問' },
  { id: 'eng', subj: '英語', name: 'Folio', full: 'Folio 英語', path: 'folio-english', key: 'folio-eigo-v1', app: 'folio-eigo', ses: 'folio-eigo-session', note: '長文・リスニング・英作文', item: 1 },
  { id: 'jpn', subj: '国語', name: 'Kotonoha', full: 'Kotonoha 国語', path: 'kotonoha', key: 'kotonoha-v1', app: 'kotonoha', ses: 'kotonoha-session', note: '現代文・古文・漢文・記述', item: 1 },
  { id: 'hist', subj: '地歴公民', name: 'Atlas', full: 'Atlas 地歴公民', path: 'jiji-note', key: 'lemma-chireki-v1', app: 'lemma-chireki', ses: 'lemma-chireki-session', note: '世界史・日本史・地理・公民' },
  { id: 'sci', subj: '理科基礎', name: 'Prism', full: 'Prism 理科基礎', path: 'prism-rika', key: 'prism-rika-v1', app: 'prism-rika', ses: 'prism-rika-session', note: '生物・化学・地学の基礎' },
  { id: 'info', subj: '情報Ⅰ', name: 'Cipher', full: 'Cipher 情報Ⅰ', path: 'cipher-joho', key: 'cipher-joho-v1', app: 'cipher-joho', ses: 'cipher-joho-session', note: 'プログラミング・データ・モラル' },
];
export const APP = Object.fromEntries(APPS.map(a => [a.id, a]));
export const UNITS = {}, UNIT = {};
for (const a of APPS) UNITS[a.id] = CATALOG[a.id].units.map(([id, name, line, era, st, g, ess]) => UNIT[a.id + ':' + id] = { id, name, line, era, st, g, ess: ess || [], app: a.id, chu: era.startsWith('中学　') });
export const LINES = Object.fromEntries(APPS.map(a => [a.id, CATALOG[a.id].lines]));
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, num = x => typeof x === 'number' && isFinite(x) ? x : 0;
const memo = {};
/** 1つのアプリの記録。なければ null。こわれていても止まらない */
export function read(id) {
  const a = APP[id]; let raw = null; try { raw = localStorage.getItem(a.key); } catch { /* 読めない環境 */ }
  const m = memo[id]; if (m && m.raw === raw) return m.v; let v = null;
  if (raw) try { const j = JSON.parse(raw); if (j && j.v === 1) v = { ...j, skills: obj(j.skills), wrong: obj(j.wrong), bk: obj(j.bk), ess: obj(j.ess), cards: obj(j.cards), days: obj(j.days), mocks: Array.isArray(j.mocks) ? j.mocks.filter(x => x && num(x.t)) : [], miss: Array.isArray(j.miss) ? j.miss : [] }; } catch { /* 読めない記録 */ }
  memo[id] = { raw, v }; return v;
}
/** 数える単元。選んだ科目と、中学範囲を入れるかで決まる */
export function scope(id, s = state()) { const p = s.set.subs[id] || []; return UNITS[id].filter(u => u.st === 0 ? s.set.jr && (u.chu || u.line === 'j' || !p.length || p.includes(u.line)) : !p.length || p.includes(u.line)); }
/** 単元の定着度 0〜1 と、手をつけたか。測り方は各アプリの mastery() と同じ */
export function mastery(u, r = read(u.app)) {
  if (!r) return { tried: 0, m: 0 };
  if (!APP[u.app].item) { let s = 0, tried = 0; for (const g of u.g) { const k = r.skills[u.id + '.' + g]; if (k) { tried++; s += num(k.s); } } return { tried, m: u.g.length ? s / u.g.length : 0 }; }
  let n = 0, ok = 0, tried = 0; for (const [g, c] of u.g) { const b = obj(r.bk[u.id + '.' + g]); for (let i = 0; i < c; i++) { n++; if (b[i]) tried++; if (b[i] === 2) ok++; } }
  for (const e of u.ess) { n++; const h = r.ess[e]; if (h) { tried++; ok += num(h.best); } } return { tried, m: n ? ok / n : 0 };
}
const known = (id, k) => { const u = k.split('.')[0]; return !!UNIT[id + ':' + u] || u === 'hard'; };
/** 復習の時期が来た問題と、直していないまちがいの数 */
export function due(id, now = Date.now()) { const r = read(id); if (!r) return 0; return Object.entries(r.skills).filter(([k, v]) => known(id, k) && num(v?.due) <= now).length + Object.entries(r.wrong).filter(([k, v]) => v && !v.done && known(id, k)).length; }
export const dayOf = (id, d = today()) => { const x = obj(read(id)?.days[d]); return { n: num(x.n), ok: num(x.ok), sec: num(x.sec) }; };
export function summary(id) {
  const r = read(id), us = scope(id), M = us.map(u => mastery(u, r)), days = r ? Object.keys(r.days).filter(d => num(r.days[d]?.n) || num(r.days[d]?.sec)).sort() : [];
  return { has: !!r, today: dayOf(id), due: due(id), m: us.length ? M.reduce((a, x) => a + x.m, 0) / us.length : 0, tried: M.filter(x => x.tried).length, total: us.length, last: days.at(-1) || '' };
}
/** つぎに進む単元。やさしい段階から、分野がかたよらないように選ぶ */
export const nextUnit = (id, base = 0) => nextUnits(id, 1, base)[0] || null;
/** つぎに進む単元を n 個。base より前の段階は、残りがほかにないときだけ出す */
export function nextUnits(id, n = 1, base = 0) {
  const r = read(id), done = obj(r?.plan?.done), all = scope(id).map(u => ({ u, open: !mastery(u, r).tried && !done['u:' + u.id] })), hi = all.filter(x => x.u.st >= base), L = hi.some(x => x.open) ? hi : all, o = [];
  while (o.length < n) {
    const left = L.filter(x => x.open); if (!left.length) break; const st = Math.min(...left.map(x => x.u.st)), rate = {}; for (const { u, open } of L) if (u.st === st) { const q = rate[u.line] ||= [0, 0]; q[1]++; if (!open) q[0]++; }
    const x = left.filter(x => x.u.st === st).sort((a, b) => rate[a.u.line][0] / rate[a.u.line][1] - rate[b.u.line][0] / rate[b.u.line][1])[0]; x.open = false; o.push(x.u);
  } return o;
}
/** 弱い単元。手をつけたのに定着していないものを、まちがいの記録の新しさも見て並べる */
export function weak(id, n = 5, now = Date.now()) {
  const r = read(id); if (!r) return []; const w = {}; for (const x of r.miss) { const u = String(x?.k || '').split('.')[0]; w[u] = (w[u] || 0) + Math.pow(.5, (now - num(x.t)) / (21 * 864e5)); }
  return scope(id).map(u => ({ u, ...mastery(u, r) })).filter(x => x.tried && x.m < .7).map(x => ({ ...x, v: 1 - x.m + Math.min(1, (w[x.u.id] || 0) * .3) })).sort((a, b) => b.v - a.v).slice(0, n);
}
export const weakAll = (n = 6) => state().set.on.flatMap(id => weak(id, 4)).sort((a, b) => b.v - a.v).slice(0, n);
/** 模試の解き直しと、まちがいノートに結びつけた単元。まだ直していないものだけ、新しい順 */
export function missed(app) {
  const o = new Map(), add = (id, from, d) => { const u = UNIT[app + ':' + id]; if (u && !(o.get(u)?.d > d)) o.set(u, { u, from, d }); };
  for (const m of state().mocks) for (const x of m.todo || []) if (x.s === app && x.u && !x.done) add(x.u, m.name, m.date);
  for (const x of state().notes) if (x.s === app && x.u && x.due && x.lv < 2) add(x.u, 'まちがいノート', iso(new Date(x.t))); return [...o.values()].sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
}
/** そのアプリの計画に入っている試験日 */
export function planOf(id) { const p = read(id)?.plan; if (!p) return null; const d = p.date || p.cfg?.exam; return d ? { date: d, done: Object.keys(obj(p.done)).length } : null; }
export const session = id => { try { return !!localStorage.getItem(APP[id].ses); } catch { return false; } };

/* ---------- アプリ内の模試 ---------- */
// [名前の形, 種類 ct=共通テストと同じ構成 / ni=二次型, 科目]。どれにも当たらないものは部分練習
const KIND = {
  math: [[/^共テ型 数学I・A/, 'ct', 'ma1'], [/^共テ型 数学II/, 'ct', 'ma2'], [/^(東大文系型|一橋型|京大文系型|難関大 文系型)/, 'ni', 'ma']],
  eng: [[/^共通テスト リーディング/, 'ct', 'er'], [/^共通テスト リスニング/, 'ct', 'el'], [/^(東大型|京大型|一橋型)/, 'ni', 'en']],
  jpn: [[/^共通テスト 本番型/, 'ct', 'jp'], [/^(東大型|京大型|一橋型|阪大型)/, 'ni', 'jp']],
  hist: [[/^歴史総合、世界史探究/, 'ct', 'w'], [/^歴史総合、日本史探究/, 'ct', 'j'], [/^地理総合、地理探究/, 'ct', 'g'], [/^公共、/, 'ct', 'c'], [/^世界史 (東大|一橋|論述)/, 'ni', 'w'], [/^日本史 (東大|400字|論述)/, 'ni', 'j'], [/^地理 東大/, 'ni', 'g']],
  sci: [[/^共通テスト型 生物基礎$/, 'ct', 'sb'], [/^共通テスト型 化学基礎$/, 'ct', 'sk'], [/^共通テスト型 地学基礎$/, 'ct', 'se'], [/^共通テスト型 .+\+/, 'ct', 'sc']],
  info: [[/^共通テスト型/, 'ct', 'in']],
};
export function classify(id, m) {
  const max = num(m.max) || 100, name = String(m.name || '模試'), hit = id === 'info' && m.full !== undefined ? (m.full ? ['', 'ct', 'in'] : null) : KIND[id].find(([r]) => r.test(name));
  return { app: id, t: m.t, d: iso(new Date(m.t)), name, score: num(m.score), max, pct: Math.max(0, Math.min(100, num(m.score) / max * 100)), kind: hit ? hit[1] : 'part', s: hit ? hit[2] : '', sec: num(m.sec), parts: Array.isArray(m.parts) ? m.parts : [] };
}
export const appMocks = id => (read(id)?.mocks || []).map(m => classify(id, m)).sort((a, b) => a.t - b.t);
export const allAppMocks = () => APPS.flatMap(a => appMocks(a.id)).sort((a, b) => b.t - a.t);
/** 模試の入口 [名前, 時間, 住所, 種類] */
export const ENTRY = {
  math: [['共テ型 数学I・A', '70分', 'kyo', 'ct'], ['共テ型 数学II・B・C', '70分', 'kyo', 'ct'], ['二次型(東大ほか)', '100〜120分', 'niji', 'ni']],
  eng: [['共テ リーディング', '80分', 'mock-kr1', 'ct'], ['共テ リスニング', '30分', 'mock-kl1', 'ct'], ['二次型(東大ほか)', '120分', 'n', 'ni']],
  jpn: [['共通テスト 本番型', '90分', 'kt', 'ct'], ['二次型(東大ほか)', '100〜150分', 'mock-t', 'ni']],
  hist: [['共通テスト(各科目)', '60分', 'kt', 'ct'], ['論述の模試', '75〜120分', 'e', 'ni']],
  sci: [['共通テスト型', '1科目30分', 'kyo', 'ct']],
  info: [['共通テスト型', '60分', 'mock-m1', 'ct']],
};

/* ---------- 時間 ---------- */
/** その日の勉強時間(秒)。アプリの記録と、紙の勉強の合計 */
export const secOf = (id, d) => dayOf(id, d).sec + num(state().log[d]?.[id]);
export const totalOf = d => APPS.reduce((a, x) => a + secOf(x.id, d), 0);
const studied = d => totalOf(d) > 0 || APPS.some(a => dayOf(a.id, d).n > 0);
export function streak(d = today()) { let n = 0; if (!studied(d)) d = addDays(d, -1); while (studied(d)) { n++; d = addDays(d, -1); } return n; }

/* ---------- まとめてバックアップ ---------- */
export const rawApps = () => { const o = {}; for (const a of APPS) { const r = localStorage.getItem(a.key); if (r) o[a.key] = r; } return o; };
/** 共通の設定から計画が自動でできただけで、まだ1問も解いていない記録 */
const blank = raw => { try { const j = JSON.parse(raw); return j?.v === 1 && !!j.settings?.sh && (!j.plan || !!j.plan.auto && !Object.keys(obj(j.plan.done)).length) && ['skills', 'hard', 'ess', 'wrong', 'fav', 'cards', 'ex', 'bk', 'read', 'draft', 'prf', 'nj', 'kt', 'days', 'miss', 'mocks'].every(k => !Object.keys(j[k] || {}).length); } catch { return false; } };
/** 記録がまだない端末にだけ書きもどす。すでに記録があるアプリは false を返し、何もしない */
export function restoreApp(id, raw) { const a = APP[id], cur = localStorage.getItem(a.key); if (cur !== null && !blank(cur)) return false; const j = JSON.parse(raw); if (!j || j.v !== 1) return false; localStorage.setItem(a.key, raw); return true; }
/** そのアプリの「記録」から読みこめる形のファイル */
export const appFile = (id, raw) => JSON.stringify({ app: APP[id].app, at: new Date().toISOString(), data: JSON.parse(raw) });
