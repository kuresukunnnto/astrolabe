// 全体計画: きょうから本番までを、月ごとに1回作って保存する。そのあとは、結果に合わせて「直す案」を出し、本人が選んだものだけ入れる(画面には依存しない)
// かかる時間や回数の決め方は Astrolabe の見積もり
import { state, save, today, at, iso, addDays, between } from './store.js';
import { APPS, APP, UNIT, ENTRY, read, scope, mastery, weak, missed, nextUnits, appMocks } from './apps.js';
import { weights, costOf, ctOf, legs } from './plan.js';
import { pick } from './score.js';
import * as auto from './auto.js';
import { wants } from './kit.js';
import { BOOKS } from '../data/books.js';
export const monthOf = d => d.slice(0, 7), LATER = 'later';
const nextM = m => { const [y, n] = m.split('-').map(Number); return monthOf(iso(new Date(y, n, 1))); }, lastD = m => addDays(nextM(m) + '-01', -1);
export const months = (a, b) => { const o = []; for (let m = monthOf(a); m <= monthOf(b) && o.length < 96; m = nextM(m)) o.push(m); return o; };
export const plus = (m, n) => { for (; n > 0; n--) m = nextM(m); return m; };
/** 種類 [名前, 1回にかかる分(直しをふくむ)]。unit 単元 / redo 解き直す単元 / ctm・nim アプリの模試 / ctp 共テの過去問 / past 二次・個別の過去問 / retry もう一度解く / again 2周目と演習 / boost 補強 / real 会場の模試 / own 自分で足した */
export const KIND = { unit: ['新しい単元', 0], redo: ['もう一度やる単元', 0], ctm: ['共テ型の模試(アプリ)', 120], nim: ['二次型の模試(アプリ)', 180], ctp: ['共通テストの過去問', 120], past: ['志望校の過去問', 210], retry: ['もう一度解く', 150], again: ['2周目と演習', 0], boost: ['補強', 0], real: ['会場で受ける模試', 0], book: ['紙の教材', 0], hsx: ['高校入試の勉強(過去問と弱点)', 0], own: ['自分で足した予定', 0] };
let n = 0; const newId = () => Date.now().toString(36) + (n++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
export const master = (s = state()) => s.master;
const sig = s => JSON.stringify([s.set.exam, ctOf(s.set), [...s.set.on].sort(), s.set.subs, s.goals[0]?.name || '', s.set.jr]);
/** その月に、教科ごとに使える分(復習を引いたあと) */
function room(m, s, d0) {
  const a = m === monthOf(d0) ? d0 : m + '-01', b = lastD(m) > s.set.exam ? s.set.exam : lastD(m), o = {}, share = 1 - auto.revOf(s); if (a > b) return o;
  for (let d = a; d <= b; d = addDays(d, 7)) { const e = addDays(d, 6) > b ? b : addDays(d, 6), M = auto.minsAt(d, s), w = weights(d, s), sum = Object.values(w).reduce((x, y) => x + y, 0); let t = 0; for (let x = d; x <= e; x = addDays(x, 1)) t += s.off[x] ? 0 : +M[at(x).getDay()] || 0; if (sum) for (const k in w) o[k] = (o[k] || 0) + t * w[k] / sum * share; }
  return o;
}
const pts = (g, k, id) => !g || !Object.values(g[k] || {}).some(x => +x) ? null : +g[k][id] || 0;
/** 二次で使わない教科では、二次だけの単元を外す */
const fits = (u, g) => !(['eng', 'jpn'].includes(u.app) && u.st >= 4 && g && !+g.ni?.[u.app]);
/** 2周目からの順番。1周目に入れる単元と、もう定着した単元 */
const nextLaps = (id, s, g) => { const L = nextUnits(id, 999, auto.from(id, s)); return [...scope(id).filter(u => !L.includes(u)), ...L].filter(u => fits(u, g)); };
/** 紙の教材の、1単位にかかる分 */
const PACE = { 語: .5, 文: 8, ページ: 5, 問: 15, 題: 20, 例題: 15, テーマ: 25, 講: 45, 章: 90, セクション: 90, 冊: 600, 回: 90, 年分: 180 }, guide = b => BOOKS.find(x => x.id === b.bk);
export const paceOf = (b, s = state()) => (PACE[b.unit] || 10) * (auto.SPD[auto.ask(s).spd]?.[1] || 1);
export const isPast = b => guide(b)?.st === 3 || /過去問|赤本|黒本|カ年/.test(b.name);
const isWord = b => b.unit === '語' || /単語|熟語|鉄壁|ターゲット|シス単|LEAP|DUO|一問一答/i.test(b.name);
/** 教材を月へ割りふる。単語帳は毎月少しずつ、ほかの本は使う時期が来た順に1冊ずつ。cap から使った分を引く */
function shelve(id, s, M, cap, y, add) {
  const now = M[0], at0 = [now, `${y - 2}-04`, `${y - 1}-04`, `${y}-04`, `${y}-09`, `${y}-12`, `${y + 1}-01`], pool = [0, 0];
  const L = s.books.filter(b => b.s === id && b.done < b.total && !isPast(b)).map(b => { const g = guide(b), own = b.by && !b.auto && b.by >= today(), st = b.done || own || !g ? now : at0[g.leg[0]] || now; return { b, p: b.done, k: paceOf(b, s), w: isWord(b) ? 1 : 0, own, st: st < now ? now : st, last: '' }; }).sort((a, b) => a.st < b.st ? -1 : a.st > b.st ? 1 : (b.b.done > 0) - (a.b.done > 0));
  for (const m of M) {
    const all = cap[m] || 0; let left = all * .6; if (!all) continue; const Q = L.filter(x => x.p < x.b.total && x.st <= m), put = (x, n) => { n = Math.min(Math.round(n), x.b.total - x.p); if (n < 1) return 0; add({ s: id, m, k: 'book', b: x.b.id, from: x.p + 1, to: x.p + n, min: Math.round(n * x.k), name: x.b.name }); x.p += n; x.last = m; const t = n * x.k; left -= t; cap[m] -= t; return t; };
    // 自分で終わりの日を決めた本を先に
    for (const x of Q.filter(x => x.own)) { const ms = M.filter(z => z >= m && z <= monthOf(x.b.by)).length || 1; put(x, Math.min(Math.ceil((x.b.total - x.p) / ms), Math.max(1, left / x.k))); }
    pool[1] += all * .15; pool[0] += all * .25;
    for (const w of [1, 0]) for (const x of Q.filter(x => !x.own && x.w === w)) { if (pool[w] < x.k || left < x.k) break; pool[w] -= put(x, Math.floor(Math.min(pool[w], left) / x.k)); if (x.p < x.b.total) break; }
    if (!Q.some(x => x.w && !x.own)) pool[1] = 0; if (!Q.some(x => !x.w && !x.own)) pool[0] = 0;
  }
  for (const x of L) if (x.p < x.b.total) add({ s: id, m: LATER, k: 'book', b: x.b.id, from: x.p + 1, to: x.b.total, min: Math.round((x.b.total - x.p) * x.k), name: x.b.name });
}
/** 教材の「始める日」と「終わらせたい日」を、計画に合わせる。自分で決めた日は変えない */
function syncBooks(s, items) {
  const now = monthOf(today()); for (const b of s.books) { const L = items.filter(x => x.k === 'book' && x.b === b.id), I = L.filter(x => x.m !== LATER).map(x => x.m).sort(); if (!L.length || (b.by && !b.auto)) continue; const by = L.some(x => x.m === LATER) || lastD(I.at(-1)) > s.set.exam ? s.set.exam : lastD(I.at(-1)), sta = I[0] > now ? I[0] + '-01' : ''; if (b.by !== by || (b.sta || '') !== sta) { b.by = by; b.auto = 1; b.sta = sta; b.t = Date.now(); } }
}
/** 本番までの中身を作る。keep はそのまま残すもの(自分で足した・動かした・解き直し) */
export function make(s = state(), keep = [], skip = []) {
  const d0 = today(), ex = s.set.exam; if (!ex || ex <= d0) return null; const g = s.goals[0], ct = ctOf(s.set), left = between(d0, ex), M = months(d0, ex), R = Object.fromEntries(M.map(m => [m, room(m, s, d0)])), y = +ex.slice(0, 4) - (at(ex).getMonth() >= 3 ? 0 : 1);
  // 単元を1周しおえたい日。1年近くあれば本番前の8月末、短ければ残りの半分あまり
  const goalD = left > 300 ? [`${y}-08-31`, addDays(ex, -120)].sort()[0] : addDays(d0, Math.round(left * .55)), endD = addDays(ex, -Math.min(75, Math.round(left * .3))), items = [...keep], add = x => items.push({ id: newId(), src: 'base', ...x });
  const hx = auto.me(s).kind === 'chu' && auto.me(s).hx > d0 ? auto.me(s).hx : '', mine = id => s.books.filter(b => b.s === id && isPast(b));
  const pastFrom = [addDays(ex, -175), addDays(d0, Math.min(30, Math.round(left * .3)))].sort().at(-1);
  for (const id of s.set.on) {
    const has = k => pts(g, k, id), useCt = !!ct && has('ct') !== 0, useNi = g ? !!has('ni') : !['sci', 'info'].includes(id), stop = useNi ? ex : ct || ex, cap = {}; let years = 0;
    for (const m of M) {
      let c = m + '-01' > stop ? 0 : R[m][id] || 0; const mid = addDays(m + '-01', 14), l = between(mid, ex), all = c, spend = (k, num, min = KIND[k][1]) => { const lim = mid <= goalD ? all * .4 : c, q = Math.min(num, Math.floor(lim / min)); if (q > 0) { const b = k === 'ctp' ? mine(id).find(x => /共通テスト/.test(x.name)) : k === 'past' ? mine(id).find(x => !/共通テスト/.test(x.name) && (!guide(x)?.uni || wants(guide(x).uni, s))) : null; add({ s: id, m, k, n: q, ...(b ? { name: `${KIND[k][0]} 「${b.name}」` } : {}) }); c -= q * min; } return Math.max(0, q); };
      if (c > 0 && hx && m <= monthOf(hx) && id !== 'info') { const t = Math.round(c * .6 / 10) * 10; if (t) { add({ s: id, m, k: 'hsx', min: t, end: hx }); c -= t; } }
      const kept = keep.filter(x => x.s === id && x.m === m && !x.done).reduce((a, x) => a + (x.k === 'redo' ? costOf(UNIT[id + ':' + x.u], s) / 2 : (KIND[x.k][1] || 0) * (x.n || 1) + (+x.min || 0)), 0); c = Math.max(0, c - kept);
      if (c > 0) {
        // 過去問の時期は、過去問を1年分とってから模試を入れ、残りで回数を増やす。2年分は最後の月に残す
        const top = l > 30 ? 8 : 10, past = q => { if (useNi && lastD(m) >= pastFrom && years < top) years += spend('past', Math.min(top - years, q)); }, inCt = useCt && m + '-01' <= ct; past(1);
        if (inCt && between(mid, ct) <= 75) spend('ctp', 2); if (inCt && l <= 420 && (l <= 200 || M.indexOf(m) % 2)) spend('ctm', l < 100 ? 2 : 1);
        past(l < 45 ? 4 : l < 120 ? 2 : 1); if (useNi && ENTRY[id].some(e => e[3] === 'ni') && l <= 200 && l > 20) spend('nim', 1);
      } cap[m] = c;
    }
    shelve(id, s, M, cap, y, add);
    // 単元。落とした単元と、進み具合に合った段階を先に
    const got = new Set([...keep, ...skip].filter(x => x.u && x.s === id).map(x => x.u)), miss = new Set(missed(id).map(x => x.u)), L = [...missed(id).map(x => x.u), ...nextUnits(id, 999, auto.from(id, s)).filter(u => !miss.has(u))].filter(u => !got.has(u.id) && fits(u, g)); let i = 0, debt = 0, j = 0, lap = 2; const all = nextLaps(id, s, g);
    // 時間があまる月も先へ急がず、1周しおえたい日までにならす。英数国は、本番の前の年度の終わりまで
    const paceD = ['math', 'eng', 'jpn'].includes(id) && `${y}-03-31` > addDays(d0, 180) ? `${y}-03-31` : goalD; let need = L.reduce((a, u) => a + costOf(u, s), 0);
    for (const m of M) {
      let c = (cap[m] || 0) - debt; debt = 0; const open = m + '-01' <= goalD || (m + '-15' <= endD && i < L.length), rest = M.filter(z => z >= m && z <= monthOf(paceD)).length, q = rest > 1 ? Math.max(60, need / rest * 1.2, (cap[m] || 0) * .35) : 1e9; let used = 0;
      if (open) while (i < L.length && c > 0 && used < q) { const u = L[i++], k = costOf(u, s); add({ s: id, m, k: miss.has(u) ? 'redo' : 'unit', u: u.id }); c -= k; used += k; need -= k; } if (c < 0) debt = -c;
      { const t = Math.round(c / 30) * 30; if (t >= 60 && open && i < L.length) add({ s: id, m, k: 'again', min: t, name: 'この月の単元の類題と、前の月の解き直し' }); else if (t >= 60) { let x = t, a = '', b = ''; while (x > 0 && lap < 4 && all.length) { b = all[j].name; a ||= b; x -= costOf(all[j], s) / 2; if (++j >= all.length) { j = 0; lap++; break; } } add({ s: id, m, k: 'again', min: t, ...(a ? { name: `${j ? lap : lap - 1}周目 ${a}${a === b ? '' : `〜${b}`}` } : { name: '弱い単元と入試レベルの演習' }) }); } }
    }
    for (; i < L.length; i++) add({ s: id, m: LATER, k: 'unit', u: L[i].id });
  }
  // 会場の模試は、本番の前の年度までは4か月ごと、最後の1年は2か月ごと
  let gap = 99; for (const m of M) { const l = between(m + '-15', ex); gap++; if (l > 60 && m + '-15' >= d0 && gap >= (l > 380 ? 4 : 2)) { if (!keep.some(x => x.k === 'real' && x.m === m)) add({ s: '', m, k: 'real', n: 1 }); gap = 0; } }
  return items;
}
/** いまの結果は計画に入っているものとして、印をつける */
const results = s => [...s.books.map(b => 'b:' + b.id), ...s.mocks.map(m => 'r:' + m.id), ...s.past.map(p => 'p:' + p.id), ...s.set.on.flatMap(id => [...appMocks(id).map(m => `a:${id}:${m.t}`), ...shaky(id).map(u => `d:${id}:${u.id}`)])];
const put = (s, items, x = {}) => { const M = s.master || {}; s.master = { v: 1, made: M.made || Date.now(), sig: sig(s), log: [], seen: {}, ...M, ...x, t: Date.now(), items }; syncBooks(s, items); save(); };
/** 作る。mode は quick 暫定 / deep より詳細。もう計画があるときは、自分で足したものを残して作り直す */
export function create(mode = 'quick') {
  const s = state(); if (s.master) { const M = s.master, prev = keepOf(M), items = rebuild(s); if (!items) return false; const seen = { ...M.seen }; for (const b of s.books) seen['b:' + b.id] = 1; put(s, items, { prev, mode, seen, sig: sig(s), log: [{ t: Date.now(), title: mode === 'deep' ? 'より詳細な計画に作り直しました' : '暫定の計画に作り直しました', why: '', n: 0 }, ...M.log].slice(0, 80) }); return true; }
  const items = make(s, shakyItems(s)); if (!items) return false; const seen = Object.fromEntries(results(s).map(k => [k, 1])); s.master = null; put(s, items, { seen, log: [{ t: Date.now(), title: `全体計画を作りました(${mode === 'deep' ? 'より詳細' : '暫定'})`, why: '', n: items.length }], mode }); return true;
}
const keepOf = M => ({ items: M.items, seen: M.seen, sig: M.sig, log: M.log, mode: M.mode });
export function remove() { state().master = null; save(); }

/* ---------- 進み具合 ---------- */
const UN = x => UNIT[x.s + ':' + x.u];
/** 項目が済んだか。単元は手をつけて半分定着、解き直しは7割、模試と過去問はその月の回数 */
export function doneOf(x, s = state()) {
  if (x.done) return true; if (x.k === 'unit') { const u = UN(x); return !u || mastery(u).m >= .5; } if (x.k === 'redo') { const u = UN(x); return !u || (mastery(u).m >= .7 && !missed(x.s).some(y => y.u === u)); }
  if (x.k === 'book') return bookOf(x, s)?.done >= x.to; if (x.k === 'hsx') return x.end < today();
  return ['ctm', 'nim', 'ctp', 'past', 'real'].includes(x.k) && countOf(x, s) >= x.n;
}
export const bookOf = (x, s = state()) => s.books.find(b => b.id === x.b);
/** 消した教材の分は、計画に出さない */
export const live = (x, s = state()) => x.k !== 'book' || !!bookOf(x, s);
export function countOf(x, s = state()) {
  const m = x.m, inM = d => monthOf(d) === m; if (x.k === 'ctm' || x.k === 'nim') return appMocks(x.s).filter(y => y.kind === (x.k === 'ctm' ? 'ct' : 'ni') && inM(y.d)).length;
  if (x.k === 'ctp' || x.k === 'past') return s.past.filter(y => y.s === x.s && inM(y.date) && /共通テスト|センター/.test(y.uni) === (x.k === 'ctp')).length; if (x.k === 'real') return s.mocks.filter(y => y.type !== 'test' && inM(y.date)).length; return 0;
}
export const started = x => { const u = x.u && UN(x); return !!u && mastery(u).tried > 0; };
export function progress(s = state()) { const L = (s.master?.items || []).filter(x => x.k === 'unit' && x.m !== LATER), now = monthOf(today()); return { all: L.length, done: L.filter(x => doneOf(x, s)).length, late: L.filter(x => x.m < now && !started(x) && !x.done).length, later: (s.master?.items || []).filter(x => x.m === LATER && !doneOf(x, s)).length }; }
/** 全体計画の順に並べた、これからやる単元 [解き直し, 新しい単元] */
export function queue(id, L, s = state()) {
  const M = s.master; if (!M || !s.set.on.includes(id)) return [[], L]; const now = monthOf(today()), I = M.items.filter(x => x.s === id && x.u), pos = new Map(I.filter(x => x.k === 'unit').map((x, i) => [x.u, x.m === LATER ? '9999' + i : x.m]));
  return [I.filter(x => x.k === 'redo' && x.m <= now && !doneOf(x, s)).map(UN).filter(Boolean), L.filter(u => !I.some(x => x.k === 'unit' && x.u === u.id && x.done)).map((u, i) => [pos.get(u.id) || '9998', i, u]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]).map(x => x[2])];
}
/** その月の、単元のほかの仕事 [{ name, go, min }]。済んだ回数は引く */
export function jobs(id, m, s = state()) {
  return (s.master?.items || []).filter(x => x.s === id && x.m === m && !['unit', 'redo', 'real'].includes(x.k) && live(x, s) && !doneOf(x, s)).flatMap(x => { const e = ENTRY[id].find(y => y[3] === (x.k === 'nim' ? 'ni' : 'ct')), one = { k: x.k, name: nameOf(x), go: ['ctm', 'nim'].includes(x.k) ? e?.[2] || '' : x.go || (['again', 'boost'].includes(x.k) ? 'drill' : ''), min: KIND[x.k][1] || +x.min || 60 }; return Array.from({ length: Math.max(1, (x.n || 1) - countOf(x, s)) }, () => ({ ...one })); });
}

/* ---------- 結果から直す案 ---------- */
/** 何度も解いたのに、正解が少ない単元 */
export function shaky(id) {
  const r = read(id); if (!r) return []; const o = []; for (const u of scope(id)) { let a = 0, ok = 0; if (!APP[id].item) for (const g of u.g) { const k = r.skills[u.id + '.' + g]; if (k) { a += +k.n || 0; ok += +k.ok || 0; } } else for (const [g, c] of u.g) { const b = r.bk[u.id + '.' + g] || {}; for (let i = 0; i < c; i++) if (b[i]) { a++; if (b[i] === 2) ok++; } } if (a >= (APP[id].item ? 4 : 8) && ok / a < .55) o.push([ok / a, u]); }
  return o.sort((p, q) => p[0] - q[0]).map(x => x[1]);
}
const shakyItems = s => s.set.on.flatMap(id => shaky(id).slice(0, 5).map((u, i) => ({ id: newId(), s: id, m: plus(monthOf(today()), i > 2 ? 1 : 0), k: 'redo', u: u.id, src: 'base' })));
/** アプリの模試で落とした単元。模試の時間に記録されたまちがいから */
const missIn = (id, m) => { const o = new Set(), a = m.t - (m.sec || 0) * 1000 - 6e5, b = m.t + 6e5; for (const x of read(id)?.miss || []) if (+x?.t >= a && x.t <= b) { const u = UNIT[id + ':' + String(x.k || '').split('.')[0]]; if (u) o.add(u); } return [...o]; };
const J = L => L.slice(0, 3).map(u => `「${u.name}」`).join('') + (L.length > 3 ? `ほか${L.length - 3}単元` : ''), P = x => Math.round(x);
/**
 * 直す案 [{ key(複数), title, why, add: [項目], redo: 組み直すか, ok: 変えなくてよい }]
 * 元になるのは、現実の模試・過去問・アプリの模試・ふだんの演習・遅れ・設定の変更
 */
export function proposals(s = state()) {
  const M = s.master; if (!M || !s.set.exam || s.set.exam <= today()) return []; const now = monthOf(today()), last = monthOf(s.set.exam), nx = nextM(now) <= last ? nextM(now) : now, o = [], seen = k => M.seen[k], plan = new Set(M.items.filter(x => x.k === 'redo' && !doneOf(x, s)).map(x => x.s + ':' + x.u)), redo = (id, L, m = now) => L.filter(u => u && !plan.has(id + ':' + u.id)).map(u => { plan.add(id + ':' + u.id); return { s: id, m, k: 'redo', u: u.id }; });
  if (M.sig !== sig(s)) o.push({ keys: [], title: '志望校・日程・科目が変わりました', why: 'いまの設定に合わせて、これからの月を組み直します。', add: [], redo: 1 });
  for (const m of [...s.mocks].sort((a, b) => a.date < b.date ? -1 : 1)) {
    const key = 'r:' + m.id; if (seen(key) || m.type === 'test') continue; const add = [], why = []; for (const a of APPS) {
      if (!s.set.on.includes(a.id)) continue; const T = (m.todo || []).filter(x => x.s === a.id && x.u && !x.done).map(x => UNIT[a.id + ':' + x.u]), p = pick(m, a.id), R = redo(a.id, T); if (R.length) { add.push(...R); why.push(`${a.subj}で落とした${J(R.map(UN))}を、今月に入れます。`); }
      if (!p) continue; const aim = auto.aim(m.date, s, m.date), low = p.dev !== null && aim ? p.dev <= aim - 3 : p.dev === null && p.pct !== null && p.pct < 50; if (low) { const W = redo(a.id, weak(a.id, 6).map(x => x.u).filter(u => !T.includes(u)).slice(0, 2)); add.push(...W, { s: a.id, m: now, k: 'boost', min: 120, go: 'drill', name: `${a.subj}の補強` }, ...(nx !== now ? [{ s: a.id, m: nx, k: 'boost', min: 180, go: 'drill', name: `${a.subj}の補強` }] : [])); why.push(p.dev !== null ? `${a.subj}は偏差値${p.dev}で、この時期の目標${aim}より低めです。補強の時間${W.length ? 'と弱い単元' : ''}を足します。` : `${a.subj}は${P(p.pct)}%でした。補強の時間${W.length ? 'と弱い単元' : ''}を足します。`); }
      else if (p.dev !== null && aim && p.dev >= aim + 3) why.push(`${a.subj}は目標より上です。いまの進め方を続けましょう。`);
    } o.push({ keys: [key], title: m.name, why: why.join('') || '目標とのずれは小さいので、計画はこのままで大丈夫です。', add, ok: !add.length });
  }
  for (const p of [...s.past].sort((a, b) => a.date < b.date ? -1 : 1)) {
    const key = 'p:' + p.id; if (seen(key) || !s.set.on.includes(p.s) || !(p.max > 0)) continue; const pc = p.score / p.max * 100, name = `${p.uni}${p.year ? ` ${p.year}年` : ''} ${APP[p.s].subj}`, add = []; let why = `${P(pc)}%でした。`;
    if (pc < 60) { add.push(...redo(p.s, weak(p.s, 6).map(x => x.u).slice(0, pc < 40 ? 3 : 2)), { s: p.s, m: [plus(now, pc < 40 ? 2 : 1), last].sort()[0], k: 'retry', n: 1, name: `${name} をもう一度` }); why += `${add.length > 1 ? '弱い単元を直してから、' : '直しをしてから、'}同じ年をもう一度解きます。`; if (pc < 40) add.push({ s: p.s, m: now, k: 'boost', min: 120, go: 'drill', name: `${APP[p.s].subj}の補強` }); } else why += pc >= 75 ? 'よく取れています。次の年へ進みましょう。' : '直しをして、次の年へ進みましょう。';
    o.push({ keys: [key], title: name, why, add, ok: !add.length });
  }
  for (const id of s.set.on) {
    const small = []; for (const m of appMocks(id)) {
      const key = `a:${id}:${m.t}`; if (seen(key)) continue; const add = [], bad = missIn(id, m); if (m.pct >= 60 && !bad.length) { if (m.kind === 'part') small.push(key); else o.push({ keys: [key], title: `${APP[id].name} ${m.name}`, why: `${P(m.pct)}%でした。計画はこのままで大丈夫です。`, add, ok: 1 }); continue; }
      add.push(...redo(id, (bad.length ? bad : weak(id, 6).map(x => x.u)).slice(0, m.pct < 60 ? 4 : 2))); if (m.pct < 60 && m.kind !== 'part') add.push({ s: id, m: nx, k: 'retry', n: 1, name: `${m.name} をもう一度`, go: ENTRY[id].find(e => e[3] === m.kind)?.[2] || '' });
      const R = add.filter(x => x.k === 'redo').map(UN); o.push({ keys: [key], title: `${APP[id].name} ${m.name}`, why: `${P(m.pct)}%でした。${R.length ? `${bad.length ? '落とした' : '弱い'}${J(R)}をもう一度やります。` : ''}${add.some(x => x.k === 'retry') ? '来月、同じ模試で確かめます。' : ''}${add.length ? '' : '直す単元は、もう計画に入っています。'}`, add, ok: !add.length });
    } if (small.length) o.push({ keys: small, title: '', why: '', add: [], ok: 1, quiet: 1 });
    const D = shaky(id).filter(u => !seen(`d:${id}:${u.id}`) && !plan.has(id + ':' + u.id)).slice(0, 3); if (D.length) o.push({ keys: D.map(u => `d:${id}:${u.id}`), title: `${APP[id].name}のふだんの演習`, why: `${J(D)}は、何度か解いても正解が半分ほどです。もう一度、解説からやり直す予定を入れます。`, add: redo(id, D) });
  }
  const NB = s.books.filter(b => !seen('b:' + b.id) && s.set.on.includes(b.s) && b.done < b.total && !isPast(b) && !M.items.some(x => x.k === 'book' && x.b === b.id)); if (NB.length && M.sig === sig(s)) o.push({ keys: NB.map(b => 'b:' + b.id), title: '教材を計画に入れます', why: `${NB.slice(0, 3).map(b => `「${b.name}」`).join('')}${NB.length > 3 ? `ほか${NB.length - 3}冊` : ''}を、使う時期の月へ割りふります。`, add: [], redo: 1 });
  const late = progress(s).late, lk = 'l:' + now; if (late >= 3 && !seen(lk) && M.sig === sig(s)) o.push({ keys: [lk], title: `先月までの${late}単元が残っています`, why: '残った分をふくめて、これからの月を組み直します。1か月につめこまず、全体にならします。', add: [], redo: 1 });
  return o;
}
export const pending = (s = state()) => proposals(s).filter(x => !x.quiet);
const keepers = s => { const now = monthOf(today()); return s.master.items.filter(x => x.m !== LATER && x.k !== 'book' && (x.fix || ['redo', 'retry', 'own', 'boost'].includes(x.k)) && (x.m >= now || !doneOf(x, s))).map(x => x.m < now ? { ...x, m: now } : x); };
/** 過ぎた月は記録として残し、これからの月だけ作り直す */
function rebuild(s, extra = []) { const now = monthOf(today()), old = s.master.items.filter(x => x.m < now && doneOf(x, s)), K = [...keepers(s), ...extra], N = make(s, K, old); if (!N) return null; const ids = new Set(N.map(x => x.id)); return [...old.filter(x => !ids.has(x.id)), ...N]; }
export function apply(L) {
  const s = state(), M = s.master, add = L.flatMap(p => p.add).map(x => ({ id: newId(), src: 'fix', ...x })), prev = keepOf(M), seen = { ...M.seen }; for (const p of L) for (const k of p.keys) seen[k] = 1;
  const items = L.some(p => p.redo) ? rebuild(s, add) : [...M.items, ...add]; if (!items) return false; const now = Date.now(), log = [...L.filter(p => !p.quiet).map(p => ({ t: now, title: p.title, why: p.why, n: p.add.length })), ...M.log].slice(0, 80); put(s, items, { seen, log, prev, ...(L.some(p => p.redo) ? { sig: sig(s) } : {}) }); return true;
}
export function skip(p) { const s = state(), M = s.master, seen = { ...M.seen }; for (const k of p.keys) seen[k] = 1; put(s, M.items, { seen, ...(p.redo && !p.keys.length ? { sig: sig(s) } : {}) }); }
export function undo() { const s = state(), p = s.master?.prev; if (!p) return false; put(s, p.items, { ...p, prev: null }); return true; }
export function rework() { const s = state(), M = s.master, prev = keepOf(M), items = rebuild(s); if (!items) return false; put(s, items, { prev, sig: sig(s), log: [{ t: Date.now(), title: 'これからの月を組み直しました', why: '', n: 0 }, ...M.log].slice(0, 80) }); return true; }
/** 自分で足す・直す・消す。動かしたものは、組み直しても動かない */
export function edit(id, x) { const s = state(), M = s.master, has = id && M.items.some(y => y.id === id); put(s, has ? x ? M.items.map(y => y.id === id ? { ...y, ...x, fix: 1 } : y) : M.items.filter(y => y.id !== id) : x ? [...M.items, { id: newId(), src: 'own', fix: 1, ...x }] : M.items, {}); }
export const legOfMonth = (m, s = state()) => legs(s.set).find(x => m + '-15' <= x.to) || legs(s.set).at(-1);
export const nameOf = x => x.k === 'book' ? `${bookOf(x)?.name || x.name} ${x.from}〜${x.to}${bookOf(x)?.unit || ''}` : x.u ? UN(x)?.name || '' : x.name || KIND[x.k][0];
/** 1か月の中身を、週ごとにならす [{ from, to, L: [{ s, name }] }] */
export function weeksOf(m, s = state()) {
  const d0 = today(), a = m + '-01' < d0 ? d0 : m + '-01', b = lastD(m) > s.set.exam ? s.set.exam : lastD(m); if (a > b) return []; const W = Math.max(1, Math.round((between(a, b) + 1) / 7)), o = Array.from({ length: W }, (_, i) => ({ from: addDays(a, i * 7), to: i === W - 1 ? b : addDays(a, i * 7 + 6), L: [] }));
  for (const id of s.set.on) {
    const I = (s.master?.items || []).filter(x => x.s === id && x.m === m && live(x, s) && !doneOf(x, s)), U = I.filter(x => x.u), one = I.filter(x => !x.u && (KIND[x.k][1] || x.k === 'own')).flatMap(x => Array(Math.max(1, (x.n || 1) - countOf(x, s))).fill(nameOf(x))), cost = U.map(x => costOf(UN(x), s) / (x.k === 'redo' ? 2 : 1)), T = cost.reduce((p, q) => p + q, 0); let c = 0;
    U.forEach((x, i) => { o[Math.min(W - 1, Math.floor(c / T * W))].L.push({ s: id, name: nameOf(x) }); c += cost[i]; });
    for (const x of I.filter(x => x.k === 'book')) { const p = Math.max(x.from - 1, bookOf(x, s).done), n = x.to - p; for (let i = 0; i < W; i++) { const f = p + Math.round(n * i / W), t = p + Math.round(n * (i + 1) / W); if (t > f) o[i].L.push({ s: id, name: nameOf({ ...x, from: f + 1, to: t }) }); } }
    one.forEach((name, i) => o[Math.min(W - 1, Math.floor((i + 1) * W / (one.length + 1)))].L.push({ s: id, name })); for (const x of I.filter(x => ['again', 'boost', 'hsx'].includes(x.k))) for (const w of o) w.L.push({ s: id, name: `${nameOf(x)}(${Math.max(10, Math.round(x.min / W / 10) * 10)}分)` });
  } return o;
}
/** 教材ごとの予定 [{ b, from 月, to 月, later 入りきらない }] */
export const shelf = (s = state()) => s.books.map(b => { const L = (s.master?.items || []).filter(x => x.k === 'book' && x.b === b.id), I = L.filter(x => x.m !== LATER).map(x => x.m).sort(); return { b, from: I[0] || '', to: I.at(-1) || '', later: L.some(x => x.m === LATER) }; }).filter(x => x.from || x.later);
