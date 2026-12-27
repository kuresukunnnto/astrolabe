// 学力からプラン: いまの偏差値と志望校の差から、時間・配分・時期ごとの目標を決める(画面には依存しない)
// 時間や配分の決め方は Astrolabe の目安で、合格を保証する計算ではない
import { state, save, today, between } from './store.js';
import { APPS } from './apps.js';
import { latestReal, realOf } from './score.js';
import { BANDS } from '../data/level.js';
import { bandOf, guess } from './univ.js';
/** 学校の形 [名前, 説明, 授業のある曜日, 授業のある日に使える分, ない日に使える分, 週のレポートの分] */
export const FORM = {
  zen: ['全日制の高校', '平日は学校、放課後と休みの日に進める', [1, 2, 3, 4, 5], 180, 480, 0],
  tei: ['定時制の高校', '夜間や昼間の授業の前後に進める', [1, 2, 3, 4, 5], 240, 420, 0],
  tsu: ['通信制の高校', '登校しない日を中心に進める', [], 90, 360, 180],
  kou: ['高卒認定で受ける', '認定試験と受験勉強を並べて進める', [], 90, 360, 0],
  sotsu: ['卒業した(浪人など)', '1日を受験勉強に使える', [], 180, 540, 0],
  chu: ['中学生', '高校に入る前から準備する', [1, 2, 3, 4, 5], 120, 360, 0],
};
const blank = () => ({ kind: '', src: 'mock', hs: 0, pos: 0, all: 0, sub: {}, mt: '', cls: [1, 2, 3, 4, 5], a: 180, b: 480, rep: 0, on: 0, hand: 0, was: null, d0: '', q: {}, jm: {}, hx: '' }); // jm 高校受験の模試(中学生) / hx 高校入試の日
export const me = (s = state()) => ({ ...blank(), ...s.set.me });
export function setMe(x) { const s = state(); s.set.me = { ...me(s), ...x }; s.set.t = Date.now(); refresh(); save(); }
/** 学校の形ごとの、いまの学力の入れ方。hs 高校の偏差値 / mock 大学受験の模試 / jm 高校受験の模試の点数 / none 入れずに土台から。先頭がはじめの形 */
export const SRCS = { zen: ['hs', 'mock'], tei: ['none', 'mock', 'hs'], tsu: ['none', 'mock', 'hs'], kou: ['none', 'mock', 'hs'], sotsu: ['mock', 'hs'], chu: ['jm', 'hs'] };
const hasSrc = (m, k) => k === 'hs' ? !!m.hs : k === 'mock' ? !!m.all || Object.keys(m.sub).length > 0 : k === 'jm' && !!fromJm(m.jm);
export const setKind = k => { const f = FORM[k], m = me(); if (f) setMe({ kind: k, cls: [...f[2]], a: f[3], b: f[4], rep: f[5], src: SRCS[k].includes(m.src) && hasSrc(m, m.src) ? m.src : SRCS[k].find(x => hasSrc(m, x)) || SRCS[k][0] }); };
const real = x => { x = +x; return isFinite(x) && x >= 20 && x <= 90 ? x : 0; };
/** 高校の偏差値(高校受験の物差し)→ 大学受験の模試の偏差値のおおよそ。大学受験は受ける人が上位にかたよるので低く出る。その差は、下の層ほど大きい */
const HS = [[35, 32], [40, 35], [50, 42], [55, 48], [60, 54], [65, 60], [70, 66], [75, 71]];
export function fromHs(h, pos = 0) { h = Math.max(35, Math.min(75, h)); const i = Math.min(HS.length - 2, HS.findIndex(([x], j) => j < HS.length - 1 && h <= HS[j + 1][0])), [a, b] = HS[i], [c, d] = HS[i + 1]; return Math.round(b + (h - a) / (c - a) * (d - b) + pos * 4); }
/** 高校受験の模試の5教科 */
export const JM = { jpn: '国語', math: '数学', eng: '英語', sci: '理科', hist: '社会' };
/**
 * 高校受験の模試 { all 全体の偏差値, r: { 教科: { s 得点, m 満点, a 平均点, d 偏差値 } } } → 大学受験の物差しでのおおよそ { dev, sub }
 * 偏差値があればそれを使う。得点だけなら、平均点(なければ55%)と、散らばり20%から見積もる
 */
export function fromJm(j) {
  const sub = {}, H = []; for (const k in JM) { const x = j?.r?.[k]; if (!x) continue; const m = +x.m || 100, has = x.s !== '' && x.s != null, h = real(x.d) || (has ? Math.max(30, Math.min(75, 50 + (x.s / m - (+x.a > 0 ? x.a / m : .55)) / .2 * 10)) : 0); if (h) { H.push(h); sub[k] = fromHs(h); } }
  const all = real(j?.all) || (H.length ? H.reduce((a, b) => a + b, 0) / H.length : 0); return all ? { dev: fromHs(all), sub } : null;
}
/** 学力を入れずに始めるときの、仮の置き場所。土台からの単元になる */
const BASE = 42.5;
/**
 * いまの学力 { dev 全体, sub 教科ごと, date いつの値か, by mock/hand/hs/jm/none, rough }。わからなければ null
 * 「模試」に入れた成績が、ここに手で入れた数字より新しければ、そちらを使う
 */
export function now(s = state(), before = '') { // before: その日より前の模試だけで見る
  const m = me(s), sub = {}; let date = '', by = '';
  for (const a of APPS) { const r = before ? realOf(a.id).filter(x => x.type !== 'test' && x.d < before).at(-1) : latestReal(a.id), h = real(m.sub[a.id]), useR = r?.dev && (!m.mt || r.d >= m.mt || (!h && !m.all)); if (useR) { sub[a.id] = r.dev; if (!s.set.on.includes(a.id)) continue; by = 'mock'; if (r.d > date) date = r.d; } else if (h) sub[a.id] = h; }
  const L = Object.entries(sub).filter(([k]) => s.set.on.includes(k)).map(x => x[1]), mean = L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;
  if (by) return { dev: Math.round(mean * 10) / 10, sub, date, by };
  if (m.src === 'mock' && (real(m.all) || L.length)) return { dev: real(m.all) || Math.round(mean * 10) / 10, sub, date: m.mt || today(), by: 'hand' };
  if (m.src === 'hs' && real(m.hs)) return { dev: fromHs(+m.hs, m.pos), sub: {}, date: m.mt || today(), by: 'hs', rough: 1 };
  if (m.src === 'jm') { const j = fromJm(m.jm); if (j) return { ...j, date: m.mt || today(), by: 'jm', rough: 1 }; }
  if (m.src === 'none' && SRCS[m.kind]?.includes('none')) return { dev: BASE, sub: {}, date: m.d0 || today(), by: 'none', rough: 1 };
  return null;
}
/** 自動で入る目標 { dev, by: band 候補から / name 名前から / uni 大学の名前だけから, band }。見当がつかなければ null */
export function autoTarget(g) { if (!g) return null; const b = bandOf(g.tg), x = b === null ? guess(g.name) : { band: b, by: 'band' }; return x && { dev: BANDS[x.band][1], ...x }; }
/** 志望校の目標の偏差値 { dev, by: self 自分で / pick 帯を選んだ / あとは autoTarget と同じ, band } */
export function target(g) { if (!g) return null; if (real(g.dev)) return { dev: +g.dev, by: 'self' }; if (g.band != null && BANDS[g.band]) return { dev: BANDS[g.band][1], by: 'pick', band: g.band }; return autoTarget(g); }
/** 教科の到達度 0 土台 / 1 基礎 / 2 標準 / 3 発展 */
export const lvOf = d => d < 45 ? 0 : d < 52.5 ? 1 : d < 60 ? 2 : 3;
export const LV = ['土台から', '基礎を固める', '標準を回す', '発展と二次型'];
const share = (g, id) => { const c = Object.values(g.ct || {}).reduce((a, b) => a + (+b || 0), 0), k = c ? (+g.ctTo || c) / c : 0, f = x => (+g.ct?.[x] || 0) * k + (+g.ni?.[x] || 0), all = APPS.reduce((a, x) => a + f(x.id), 0); return all ? f(id) / all : null; };
/** 配分の足し引き [数, 理由]。時期ごとの重みに足す */
export function adj(id, s = state()) {
  const g = s.goals[0], n = now(s), t = target(g); if (!n || !t) return [0, '']; const p = share(g, id), d = n.sub[id], gap = d ? t.dev - d : null, avg = t.dev - n.dev; let v = 0; const why = [];
  if (p === 0) return [-2, '志望校の配点に入っていない'];
  if (gap !== null) { if (gap >= 15) { v += 2; why.push(`目標まで${r1(gap)}`); } else if (gap >= 7) { v++; why.push(`目標まで${r1(gap)}`); } else if (gap <= 0) { v--; why.push('目標に届いている'); } if (gap - avg >= 4) { v++; why.push('ほかの教科より差が大きい'); } }
  else if (avg >= 8 && ['math', 'eng'].includes(id)) { v++; why.push('伸びるまでに時間がかかる'); }
  const x = ask(s).str?.[id]; if (x === -1) { v++; why.push('苦手と答えた'); } else if (x === 1 && !d) { v--; why.push('得意と答えた'); }
  if (p !== null && p >= .25) { v++; why.push('配点が大きい'); } return [v, why.join('・')];
}
const r1 = x => Math.round(x * 10) / 10, r10 = x => Math.round(x / 10) * 10;
/** 使える時間のうち、どれだけを受験勉強に回すか 0.2〜1。本番が近いほど、差が大きいほど増やす */
export function load(left, gap) { const b = left > 900 ? .3 : left > 540 ? .4 : left > 360 ? .5 : left > 180 ? .7 : .85; return Math.max(.2, Math.min(1, b + Math.max(-.1, Math.min(.3, gap / 5 * .08)))); }
/** 計画の全体。足りないものがあれば need に入れて返す */
export function build(s = state(), day = today()) {
  const g = s.goals[0], m = me(s), n = now(s), t = target(g), need = [!g && 'goal', !s.set.exam && 'exam', !m.kind && 'kind', !n && 'now', g && !t && 'target'].filter(Boolean); if (need.length) return { need };
  const left = Math.max(1, between(day, s.set.exam)), gap = r1(t.dev - n.dev), k = load(left, gap), free = 7 - m.cls.length, rep = free ? m.rep / free : 0;
  const want = (c, x) => Math.max(0, (c ? m.a : m.b) - (c ? 0 : rep) - (ask(s).act?.includes(x) ? +ask(s).actm || 0 : 0)), ceil = d => Math.max(0, Math.floor(Math.min(fits(d, s), ramp(d, s, day)) / 10) * 10);
  const mins = Array.from({ length: 7 }, (_, d) => { const c = m.cls.includes(d), cap = want(c, d); return cap && ask(s).rest !== d ? Math.min(Math.max(Math.min(cap, 20), r10(cap * k)), ceil(d)) : 0; }), week = mins.reduce((a, b) => a + b, 0);
  const goal = mins.map((v, d) => { const cap = want(m.cls.includes(d), d); return v && Math.min(Math.max(Math.min(cap, 20), r10(cap * k)), Math.floor(fits(d, s) / 10) * 10); }); // 慣れたあとの時間
  const pace = r1(gap / Math.max(.25, left / 365)), hard = gap <= 0 ? 0 : pace <= 4 ? 1 : pace <= 8 ? 2 : pace <= 14 ? 3 : 4;
  return { need, g, n, t, gap, left, k, mins, goal, week, total: Math.round(week * left / 7 / 60), pace, hard, full: Math.round(week / Math.max(1, m.cls.length * m.a + free * m.b - (free ? m.rep : 0)) * 100) };
}
/** 先の日の、曜日ごとの分。自動でなければ、いまの設定のまま */
export const minsAt = (d, s = state()) => { if (!active(s) || me(s).hand) return s.set.mins; const p = build(s, d); return p.need.length ? s.set.mins : p.mins; };
export const HARD = ['目標に届いています', '無理のないペース', 'しっかり続けるペース', 'きつめのペース', 'かなり厳しいペース'];
/** その日までに届いていたい偏差値。本番までの道のりの9割の所で、目標に着くように引く */
export function aim(d, s = state(), before = '') { const n = now(s, before), t = target(s.goals[0]), e = s.set.exam; if (!n || !t || !e || t.dev <= n.dev) return null; const f = Math.max(0, Math.min(1, between(n.date, d) / Math.max(1, between(n.date, e) * .9))); return Math.round(n.dev + (t.dev - n.dev) * f); }
/** 自動のときは、成績や残り日数が変わるたびに1日の時間を組み直す */
export function refresh(s = state()) { const m = me(s); if (!m.on || m.hand) return false; const p = build(s); if (p.need.length || JSON.stringify(p.mins) === JSON.stringify(s.set.mins)) return false; s.set.mins = p.mins; save(); return true; }
export function start() { const s = state(), m = me(s); if (build(s).need.length) return false; const was = m.on ? m.was : { mins: [...s.set.mins], w: s.set.w }; s.set.w = null; s.set.start ||= today(); setMe({ on: 1, hand: 0, was, d0: m.on && m.d0 || today() }); return true; }
export function stop() { const s = state(), w = me(s).was; if (w) { s.set.mins = [...w.mins]; s.set.w = w.w; } setMe({ on: 0, hand: 0, was: null }); }
export const active = (s = state()) => !!me(s).on;
/** 自動のときの、その教科の到達度。わからなければ null */
export const level = (id, s = state()) => { if (!active(s)) return null; const n = now(s); return n ? levelOf(id, n, s) : null; };
/** 到達度ごとの、教科の進め方 */
export const HOW = {
  math: ['中学の総点検から数I・Aの基本例題へ', '例題を自力で解けるまで戻り、標準の型を増やす', '標準の型を時間を計って。共テ型も混ぜる', '発展の型と二次の大問'],
  eng: ['中1・2の文法と、短い長文を音読まで', '高1・2の文法と、週3本の長文', '共テ型と標準の長文、英作文の型', '難関の長文、要約、二次型の英作文'],
  jpn: ['口語文法とやさしい文章、古典文法の最初', '古典文法と句形を終わらせる', '古文・漢文の標準と、現代文の記述', '二次型の記述を書いて採点'],
  hist: ['中学の歴史・地理・公民を1周', '通史を1周して、流れをつかむ', '共テ型の大問と、弱い時代の補強', '論述を書いて採点'],
  sci: ['中学理科の弱い単元', '基礎科目の単元を1周', '共テ型の大問', '満点ねらいの問題'],
  info: ['情報の言葉としくみ', '4分野を1周', '第3問・第4問の練習', '60分の通し'],
};
/* ---------- くわしく聞いた答え ---------- */
/**
 * me.q: na/nb いまの勉強時間(用事のある日・ない日) / sa/sb 始められる時刻 / end 終える時刻 / act 部活や塾の曜日 / actm その分 / rest 休む曜日(-1 はなし)
 * len 集中が続く分 / mix 1日の教科数 few・mid・many / best 頭が動く時間 am・pm / str 教科ごとの得意(1)・ふつう(0)・苦手(-1) / prog 教科ごとの進み具合 0〜3 / spd 進む速さ / worry 困っていること / test 定期テストも大事か / wish ひとこと
 */
export const ask = (s = state()) => s.set.me?.q || {};
export const setAsk = x => setMe({ q: { ...ask(), ...x } });
export const PROG = ['これから', '習っている途中', 'ひと通り終わった', '入試の演習に入った'];
export const SPD = { slow: ['じっくり', 1.35], mid: ['ふつう', 1], fast: ['速い', .75] };
/** 困っていること [名前, 計画での扱い] */
export const WORRY = {
  start: ['何からやればいいかわからない', '毎日の課題を、上から順にやれば進む形で出します。迷ったら、時間割の1つめだけ始めてください。'],
  keep: ['続かない', '増やす速さを半分にしました。できない日があっても、次の日にたまらない組み方です。'],
  time: ['時間が足りない', '復習と新しい単元だけにしぼります。移動時間は、単語と一問一答に回すのがおすすめです。'],
  forget: ['覚えてもすぐ忘れる', '復習を、時間の3割に増やしました。新しい単元より先に入れています。'],
  score: ['勉強しても点が伸びない', '模試で落とした単元を先に出します。成績を入れるときに「解き直す問題」も入れてください。'],
  slip: ['ケアレスミスが多い', '「模試」でまちがいの原因を記録し、同じ型を次の週にもう一度解きます。'],
  phone: ['スマホを見てしまう', '集中タイマーを使い、区切りの長さを短めから始めるのがおすすめです。'],
};
const hmin = t => { const m = /^(\d\d?):(\d\d)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
export const clockOf = n => `${Math.floor(n / 60) % 24}:${String(n % 60).padStart(2, '0')}`;
export const blockOf = (s = state()) => active(s) && +ask(s).len || 30;
const MEAL = [[720, 780], [1140, 1200]], REST = 10;
/** その日に勉強できる時間帯 [始まり, 終わり](0時からの分)。時刻を聞いていなければ null */
export function windowOf(wd, s = state()) {
  const q = ask(s), a = hmin(me(s).cls.includes(wd) ? q.sa : q.sb); let b = hmin(q.end); if (a === null || b === null) return null; if (b <= a) b += 1440;
  return [Math.min(b, a + (q.act?.includes(wd) ? +q.actm || 0 : 0)), b];
}
/** 時刻を割り当てる。L は [{ min, … }]。食事の時間を空け、集中が続く長さごとに10分休む。入りきらない分は over */
export function place(L, wd, s = state()) {
  const w = windowOf(wd, s), B = blockOf(s), out = []; let t = w ? w[0] : 0, run = 0, over = 0;
  for (const x of L) { let left = x.min; while (left > 0) {
    if (!w) { out.push({ ...x, from: null, to: null }); break; }
    if (B - run < 10) { t += REST; run = 0; } for (const [p, q] of MEAL) if (t >= p && t < q) { t = q; run = 0; }
    const meal = MEAL.find(([p]) => p > t)?.[0] ?? 9999; let b = Math.min(left, B - run); if (left - b < 10) b = left; // 端の数分は、休けいで切らない
    if (t + b > meal) { b = meal - t; if (b < 10) { t = meal; continue; } } if (t + b > w[1]) b = w[1] - t; if (b < 5) { over += left; break; }
    const y = out.at(-1), same = y && y.src === x && y.to === t; if (same) { y.min += b; y.to += b; } else out.push({ ...x, min: b, from: t, to: t + b, src: x }); t += b; run += b; left -= b;
  } } return { out, over };
}
/** 時間帯に入る最大の分 */
export const fits = (wd, s = state()) => windowOf(wd, s) ? place([{ min: 1440 }], wd, s).out.reduce((a, x) => a + x.min, 0) : 1440;
/** いまの勉強時間から、少しずつ増やす。計画を始めてからの週の数で、その日の上限が上がる */
export function ramp(wd, s = state(), d = today()) { const q = ask(s), c = me(s).cls.includes(wd), n = c ? q.na : q.nb; if (n == null) return 9999; const w = Math.max(0, Math.floor(between(me(s).d0 || d, d) / 7)), k = q.worry?.includes('keep') ? .5 : 1; return +n + (c ? 20 : 40) + Math.floor((c ? 15 : 30) * k * w); }
/** 復習に回す割合 */
export const revOf = (s = state()) => ask(s).worry?.includes('forget') ? .3 : .2;
/** 進み具合の答えに合わせて、単元を始める段階 */
export const from = (id, s = state()) => { const p = active(s) ? ask(s).prog?.[id] : null; return p == null ? 0 : ['eng', 'jpn'].includes(id) ? p : Math.min(1, p); };
/** 教科ごとの到達度。偏差値がない教科は、進み具合の答えで直す */
export function levelOf(id, n, s = state()) { const d = n.sub[id], l = lvOf(d || n.dev), p = ask(s).prog?.[id]; return d || p == null ? l : Math.max(l - 1, Math.min(l + 1, p)); }
/** 大事にするテストが近いとき、その予定 */
export const testNear = (d = today(), s = state()) => active(s) && ask(s).test ? s.ev.filter(e => e.kind === 'test' && e.date >= d && between(d, e.date) <= 10).sort((a, b) => a.date < b.date ? -1 : 1)[0] || null : null;
/** 答えの一覧 [問い, 答え]。相談の文にも使う */
export function answers(s = state()) {
  const q = ask(s), W = '日月火水木金土', T = Object.fromEntries(APPS.map(a => [a.id, a.subj])), on = s.set.on, by = (o, v) => on.filter(k => o?.[k] === v).map(k => T[k]).join('・'), cls = me(s).cls.length > 0;
  return [
    q.nb != null && ['いまの勉強時間', cls ? `用事のある日 ${q.na ?? 0}分、ない日 ${q.nb}分` : `1日 ${q.nb}分`],
    q.end && ['勉強できる時刻', `${cls && q.sa ? `用事のある日 ${q.sa}から、` : ''}${q.sb ? `ない日 ${q.sb}から、` : ''}${q.end}まで`],
    q.act && ['部活・塾・バイト', q.act.length ? `${[...q.act].sort().map(d => W[d]).join('・')}に${q.actm || 0}分` : 'なし'],
    q.rest != null && ['休む曜日', q.rest < 0 ? '決めない' : W[q.rest] + '曜日'], q.len && ['集中が続く長さ', `${q.len}分`], q.mix && ['1日の教科', { few: '少なく、深く', mid: 'ふつう', many: '多く、少しずつ' }[q.mix]], q.best && ['頭が動く時間', q.best === 'am' ? '始めのほう' : 'あとのほう'],
    q.str && ['得意と苦手', [by(q.str, 1) && `得意 ${by(q.str, 1)}`, by(q.str, -1) && `苦手 ${by(q.str, -1)}`].filter(Boolean).join('、') || 'とくになし'],
    q.prog && ['進み具合', on.filter(k => q.prog[k] != null).map(k => `${T[k]} ${PROG[q.prog[k]]}`).join('、')], q.spd && ['進む速さ', SPD[q.spd][0]], q.worry && ['困っていること', q.worry.map(k => WORRY[k][0]).join('、') || 'とくになし'], q.test != null && ['定期テスト', q.test ? '大事にする(10日前から範囲を入れる)' : '受験勉強を優先'], q.wish && ['ひとこと', q.wish],
  ].filter(x => x && x[1]);
}
/** 学校の形ごとの進め方 [見出し, 説明] */
export const TIPS = {
  zen: [['授業を土台にする', '授業の範囲をその週のうちに片づけると、受験勉強と二重になりません。'], ['休みの日に模試型を', 'まとまった時間のいる通しの演習は、休みの日に置きます。']],
  tei: [['授業のない時間帯を固定する', '夜間なら午前か昼、昼間なら夜に、毎日同じ時間で始めるのがおすすめです。仕事がある日は、使える分を減らしてください。'], ['進度の差はアプリで先に', '学校で扱う範囲が入試に足りないことがあります。英語と数学は、学校を待たずに単元を進めます。'], ['卒業の年を確かめる', '3年で卒業できるかは、学校と単位の取り方によります。受ける年とずれていないか、先生に確かめてください。']],
  tsu: [['レポートの日を決める', 'レポートの分は、受験勉強の時間から先に引いてあります。ためずに、毎週同じ日に出すのが安全です。'], ['スクーリングと試験の日を空ける', '登校や試験で勉強できない日は、計画で「休む」にすると、その日を空けて配分を組み直します。'], ['朝の始まりを決める', '1日の区切りがないので、始める時刻だけは毎日同じにします。'], ['模試は自分で申し込む', '学校でまとめて受けないときは、会場で受けられる模試を、年に数回入れておきます。']],
  kou: [['認定試験を先に', '出願に間に合うように、必要な科目を早めに取り終えます。日程と科目は、文部科学省の案内で確かめてください。'], ['認定の勉強を土台に使う', '英語・数学・国語は、受験勉強の基礎の段階と重なります。'], ['模試は自分で申し込む', '会場で受けられる模試を、年に数回入れておきます。']],
  sotsu: [['弱い教科から始める', '前の年の成績を見て、点の落ちた単元から直します。'], ['1日を3つに分ける', '午前・午後・夜で教科を変えると、長い時間でも続きます。']],
  chu: [['中学の範囲を先に終える', '高校受験の勉強が、そのまま大学受験の土台になります。'], ['英語と数学だけ先へ', '余裕があれば、高校の範囲に少し入ります。']],
};
