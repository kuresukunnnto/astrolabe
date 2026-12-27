// Astrolabe 自身の記録。ほかのアプリの記録は読むだけで、ここからは書きかえない(apps.js)
const KEY = 'astrolabe-v1', APP = 'astrolabe'; // 公開したあとは変えない
export const DAY = 864e5;
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso();
export const at = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
/** 日付 a から b までの日数 */
export const between = (a, b) => Math.round((at(b) - at(a)) / DAY);
/** その週の月曜日 */
export const monday = s => addDays(s, -((at(s).getDay() + 6) % 7));
export const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && iso(at(s)) === s;
/**
 * set: exam 本番の日(第1志望の試験日があれば、いつもそれと同じ) / ctd 自分で入れた共通テストの日(空なら目安) / share 各アプリに設定を渡すか / start 計画を始めた日 / mins 曜日ごとの分(日曜から) / on 使う教科 / w 自分で決めた配分(null はおまかせ)
 *      me 学力からプランの入力(いまの学力・学校の形・使える時間。auto.js) /
 *      subs 選んだ科目 / jr 中学範囲を数えるか
 */
const fresh = () => ({ v: 1, set: { exam: '', start: '', ct: true, ctd: '', share: 0, mins: [90, 60, 60, 60, 60, 60, 90], on: ['math', 'eng', 'jpn', 'hist', 'sci', 'info'], w: null, subs: { hist: [], sci: [] }, jr: true, theme: '', win: 'in', me: null, t: 0 }, goals: [], mocks: [], ev: [], books: [], notes: [], past: [], apply: [], bag: {}, log: {}, check: {}, off: {}, memo: {}, est: { ct: {}, ni: {} }, timer: null, course: null, ai: null, master: null, del: {}, saved: 0 });
const fill = j => { const f = fresh(), s = { ...f, ...j, set: { ...f.set, ...j.set } }; s.set.subs = { ...f.set.subs, ...s.set.subs }; s.est = { ...f.est, ...s.est }; if (!s.ai?.days || typeof s.ai.days !== 'object') s.ai = null; if (!Array.isArray(s.master?.items)) s.master = null; else { s.master.seen ||= {}; s.master.log ||= []; } return s; };
let S = fresh();
export function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); S = j && j.v === 1 ? fill(j) : fresh(); } catch { S = fresh(); } return S; }
load();
export const state = () => S;
let hook = null; /** 保存したあとに1つだけ呼ぶ(share.js が使う) */ export const onSave = f => { hook = f; };
export function save() { let ok = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { ok = false; } hook?.(); return ok; }
/** 本番の日と、第1志望の試験日は同じもの。片方を変えたら、もう片方もそろえる */
const lead = () => { const d = S.goals[0]?.date; if (d && d !== S.set.exam) { S.set.exam = d; S.set.start ||= today(); S.set.t = Date.now(); } };
export const setting = (k, v) => { S.set[k] = v; S.set.t = Date.now(); if (k === 'exam' && S.goals[0] && v) { S.goals[0].date = v; S.goals[0].t = Date.now(); } save(); };
let n = 0; const newId = () => Date.now().toString(36) + (n++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
/** 一覧(goals・mocks・ev・books・notes・past・apply)に1件入れる。id があれば上書き */
export function put(list, x) { const L = S[list], i = x.id ? L.findIndex(y => y.id === x.id) : -1, y = { ...x, id: x.id || newId(), t: Date.now() }; if (i >= 0) L[i] = y; else L.push(y); if (list === 'goals') lead(); save(); return y; }
export function drop(list, id) { S[list] = S[list].filter(x => x.id !== id); S.del[id] = Date.now(); if (list === 'goals') lead(); save(); }
export function topGoal(id) { const L = S.goals, i = L.findIndex(g => g.id === id); if (i > 0) { L.unshift(...L.splice(i, 1)); lead(); save(); } }
export const find = (list, id) => S[list].find(x => x.id === id);

// 紙の勉強の時間
export function addLog(date, sub, sec) { const d = S.log[date] ||= {}; d[sub] = Math.max(0, Math.min(86400, Math.round((d[sub] || 0) + sec))); if (!d[sub]) delete d[sub]; if (!Object.keys(d).length) delete S.log[date]; save(); }
/** goal: 終わりにする分 / brk: そのあとの休けいの分 / rest: 休けい中 */
export const startTimer = (sub, x = {}) => { S.timer = { s: sub, t0: Date.now(), ...x }; save(); };
/** 止め忘れにそなえて、1回は6時間まで。日をまたいだら始めた日に入れる */
export function stopTimer(keep = true) { const t = S.timer; if (!t) return 0; if (t.rest) { S.timer = null; save(); return 0; } const sec = Math.min(t.goal ? t.goal * 60 : 6 * 3600, Math.max(0, Math.round((Date.now() - t.t0) / 1000))); S.timer = null; if (keep && sec >= 30) addLog(iso(new Date(t.t0)), t.s, sec); else save(); return sec; }

/** 教材を date までに進めた位置を記録する */
export function bookTo(id, done) { const b = find('books', id); if (!b) return; b.done = Math.max(0, Math.min(b.total, Math.round(done))); (b.log ||= {})[today()] = b.done; const k = Object.keys(b.log).sort(); while (k.length > 120) delete b.log[k.shift()]; b.t = Date.now(); save(); }
export const toggleCheck = k => { const [d] = k.split(':'), c = S.check[d] ||= {}; if (c[k]) delete c[k]; else c[k] = 1; for (const x of Object.keys(S.check).sort().slice(0, -60)) delete S.check[x]; save(); };
export const checked = k => !!S.check[k.split(':')[0]]?.[k];

// バックアップ
const num = x => typeof x === 'number' && isFinite(x) ? x : 0;
/** 2つの記録を合わせる。同じものは新しい方、勉強時間は長い方を残す */
export function merge(a, b) {
  const A = fill(a), B = fill(b), o = fill(A); o.del = { ...B.del, ...A.del };
  for (const l of ['goals', 'mocks', 'ev', 'books', 'notes', 'past', 'apply']) { const m = new Map(); for (const x of [...A[l], ...B[l]]) if (x && x.id && !(num(o.del[x.id]) >= num(x.t)) && !(m.has(x.id) && num(m.get(x.id).t) >= num(x.t))) m.set(x.id, x); o[l] = [...m.values()]; }
  o.log = {}; for (const L of [A.log, B.log]) for (const d in L) for (const s in L[d]) { const x = o.log[d] ||= {}; x[s] = Math.max(x[s] || 0, num(L[d][s])); }
  o.check = { ...B.check, ...A.check }; o.memo = { ...B.memo, ...A.memo }; o.off = { ...B.off, ...A.off }; o.bag = { ...B.bag, ...A.bag }; if (num(B.set.t) > num(A.set.t)) { o.set = B.set; o.est = B.est; } if (num(B.ai?.t) > num(A.ai?.t)) o.ai = B.ai; if (num(B.master?.t) > num(A.master?.t)) o.master = B.master; return o;
}
export const own = () => ({ app: APP, at: new Date().toISOString(), data: S });
export function restore(d) { if (!d || d.v !== 1) throw new Error('Astrolabeのバックアップではないようです'); S = merge(S, d); save(); }
export const markSaved = () => { S.saved = Date.now(); save(); };
export const reset = () => { S = fresh(); save(); };
