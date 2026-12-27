// 学力からプラン: いまの偏差値と志望校の差から、時間・配分・時期ごとの目標を決める(画面には依存しない)
// 時間や配分の決め方は Astrolabe の目安で、合格を保証する計算ではない
import { state, save, today, between } from './store.js';
import { APPS } from './apps.js';
import { latestReal } from './score.js';
import { LEVEL, BANDS } from '../data/level.js';
/** 学校の形 [名前, 説明, 授業のある曜日, 授業のある日に使える分, ない日に使える分, 週のレポートの分] */
export const FORM = {
  zen: ['全日制の高校', '平日は学校、放課後と休みの日に進める', [1, 2, 3, 4, 5], 180, 480, 0],
  tei: ['定時制の高校', '夜間や昼間の授業の前後に進める', [1, 2, 3, 4, 5], 240, 420, 0],
  tsu: ['通信制の高校', '登校しない日を中心に進める', [], 90, 360, 180],
  kou: ['高卒認定で受ける', '認定試験と受験勉強を並べて進める', [], 90, 360, 0],
  sotsu: ['卒業した(浪人など)', '1日を受験勉強に使える', [], 180, 540, 0],
  chu: ['中学生', '高校に入る前から準備する', [1, 2, 3, 4, 5], 120, 360, 0],
};
const blank = () => ({ kind: '', src: 'mock', hs: 0, pos: 0, all: 0, sub: {}, mt: '', cls: [1, 2, 3, 4, 5], a: 180, b: 480, rep: 0, on: 0, hand: 0, was: null });
export const me = (s = state()) => ({ ...blank(), ...s.set.me });
export function setMe(x) { const s = state(); s.set.me = { ...me(s), ...x }; s.set.t = Date.now(); refresh(); save(); }
export const setKind = k => { const f = FORM[k]; if (f) setMe({ kind: k, cls: [...f[2]], a: f[3], b: f[4], rep: f[5], ...(me().all || me().hs || Object.keys(me().sub).length ? {} : { src: k === 'zen' || k === 'chu' ? 'hs' : 'mock' }) }); };
const real = x => { x = +x; return isFinite(x) && x >= 20 && x <= 90 ? x : 0; };
/** 高校の偏差値(高校受験の物差し)→ 大学受験の模試の偏差値のおおよそ。大学受験は受ける人が上位にかたよるので低く出る。その差は、下の層ほど大きい */
const HS = [[35, 32], [40, 35], [50, 42], [55, 48], [60, 54], [65, 60], [70, 66], [75, 71]];
export function fromHs(h, pos = 0) { h = Math.max(35, Math.min(75, h)); const i = Math.min(HS.length - 2, HS.findIndex(([x], j) => j < HS.length - 1 && h <= HS[j + 1][0])), [a, b] = HS[i], [c, d] = HS[i + 1]; return Math.round(b + (h - a) / (c - a) * (d - b) + pos * 4); }
/**
 * いまの学力 { dev 全体, sub 教科ごと, date いつの値か, by mock/hand/hs, rough }。わからなければ null
 * 「模試」に入れた成績が、ここに手で入れた数字より新しければ、そちらを使う
 */
export function now(s = state()) {
  const m = me(s), sub = {}; let date = '', by = '';
  for (const a of APPS) { const r = latestReal(a.id), h = real(m.sub[a.id]), useR = r?.dev && (!m.mt || r.d >= m.mt || (!h && !m.all)); if (useR) { sub[a.id] = r.dev; if (!s.set.on.includes(a.id)) continue; by = 'mock'; if (r.d > date) date = r.d; } else if (h) sub[a.id] = h; }
  const L = Object.entries(sub).filter(([k]) => s.set.on.includes(k)).map(x => x[1]), mean = L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;
  if (by) return { dev: Math.round(mean * 10) / 10, sub, date, by };
  if (m.src === 'mock' && (real(m.all) || L.length)) return { dev: real(m.all) || Math.round(mean * 10) / 10, sub, date: m.mt || today(), by: 'hand' };
  if (m.src === 'hs' && real(m.hs)) return { dev: fromHs(+m.hs, m.pos), sub: {}, date: m.mt || today(), by: 'hs', rough: 1 };
  return null;
}
/** 志望校の目標の偏差値 { dev, by: self 自分で / band 目安, band } */
export function target(g) { if (!g) return null; if (real(g.dev)) return { dev: +g.dev, by: 'self' }; const b = g.band ?? LEVEL[g.tg]; return BANDS[b] ? { dev: BANDS[b][1], by: g.band != null ? 'pick' : 'band', band: b } : null; }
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
  if (p !== null && p >= .25) { v++; why.push('配点が大きい'); } return [v, why.join('・')];
}
const r1 = x => Math.round(x * 10) / 10, r10 = x => Math.round(x / 10) * 10;
/** 使える時間のうち、どれだけを受験勉強に回すか 0.2〜1。本番が近いほど、差が大きいほど増やす */
export function load(left, gap) { const b = left > 900 ? .3 : left > 540 ? .4 : left > 360 ? .5 : left > 180 ? .7 : .85; return Math.max(.2, Math.min(1, b + Math.max(-.1, Math.min(.3, gap / 5 * .08)))); }
/** 計画の全体。足りないものがあれば need に入れて返す */
export function build(s = state()) {
  const g = s.goals[0], m = me(s), n = now(s), t = target(g), need = [!g && 'goal', !s.set.exam && 'exam', !m.kind && 'kind', !n && 'now', g && !t && 'target'].filter(Boolean); if (need.length) return { need };
  const left = Math.max(1, between(today(), s.set.exam)), gap = r1(t.dev - n.dev), k = load(left, gap), free = 7 - m.cls.length, rep = free ? m.rep / free : 0;
  const mins = Array.from({ length: 7 }, (_, d) => { const c = m.cls.includes(d), cap = Math.max(0, (c ? m.a : m.b) - (c ? 0 : rep)); return cap ? Math.max(Math.min(cap, 20), r10(cap * k)) : 0; }), week = mins.reduce((a, b) => a + b, 0);
  const pace = r1(gap / Math.max(.25, left / 365)), hard = gap <= 0 ? 0 : pace <= 4 ? 1 : pace <= 8 ? 2 : pace <= 14 ? 3 : 4;
  return { need, g, n, t, gap, left, k, mins, week, total: Math.round(week * left / 7 / 60), pace, hard, full: Math.round(week / Math.max(1, m.cls.length * m.a + free * m.b - (free ? m.rep : 0)) * 100) };
}
export const HARD = ['目標に届いています', '無理のないペース', 'しっかり続けるペース', 'きつめのペース', 'かなり厳しいペース'];
/** その日までに届いていたい偏差値。本番までの道のりの9割の所で、目標に着くように引く */
export function aim(d, s = state()) { const n = now(s), t = target(s.goals[0]), e = s.set.exam; if (!n || !t || !e || t.dev <= n.dev) return null; const f = Math.max(0, Math.min(1, between(n.date, d) / Math.max(1, between(n.date, e) * .9))); return Math.round(n.dev + (t.dev - n.dev) * f); }
/** 自動のときは、成績や残り日数が変わるたびに1日の時間を組み直す */
export function refresh(s = state()) { const m = me(s); if (!m.on || m.hand) return false; const p = build(s); if (p.need.length || JSON.stringify(p.mins) === JSON.stringify(s.set.mins)) return false; s.set.mins = p.mins; save(); return true; }
export function start() { const s = state(), m = me(s); if (build(s).need.length) return false; const was = m.on ? m.was : { mins: [...s.set.mins], w: s.set.w }; s.set.w = null; s.set.start ||= today(); setMe({ on: 1, hand: 0, was }); return true; }
export function stop() { const s = state(), w = me(s).was; if (w) { s.set.mins = [...w.mins]; s.set.w = w.w; } setMe({ on: 0, hand: 0, was: null }); }
export const active = (s = state()) => !!me(s).on;
/** 自動のときの、その教科の到達度。わからなければ null */
export const level = (id, s = state()) => { if (!active(s)) return null; const n = now(s); return n ? lvOf(n.sub[id] || n.dev) : null; };
/** 到達度ごとの、教科の進め方 */
export const HOW = {
  math: ['中学の総点検から数I・Aの基本例題へ', '例題を自力で解けるまで戻り、標準の型を増やす', '標準の型を時間を計って。共テ型も混ぜる', '発展の型と二次の大問'],
  eng: ['中1・2の文法と、短い長文を音読まで', '高1・2の文法と、週3本の長文', '共テ型と標準の長文、英作文の型', '難関の長文、要約、二次型の英作文'],
  jpn: ['口語文法とやさしい文章、古典文法の最初', '古典文法と句形を終わらせる', '古文・漢文の標準と、現代文の記述', '二次型の記述を書いて採点'],
  hist: ['中学の歴史・地理・公民を1周', '通史を1周して、流れをつかむ', '共テ型の大問と、弱い時代の補強', '論述を書いて採点'],
  sci: ['中学理科の弱い単元', '基礎科目の単元を1周', '共テ型の大問', '満点ねらいの問題'],
  info: ['情報の言葉としくみ', '4分野を1周', '第3問・第4問の練習', '60分の通し'],
};
/** 学校の形ごとの進め方 [見出し, 説明] */
export const TIPS = {
  zen: [['授業を土台にする', '授業の範囲をその週のうちに片づけると、受験勉強と二重になりません。'], ['休みの日に模試型を', 'まとまった時間のいる通しの演習は、休みの日に置きます。']],
  tei: [['授業のない時間帯を固定する', '夜間なら午前か昼、昼間なら夜に、毎日同じ時間で始めるのがおすすめです。仕事がある日は、使える分を減らしてください。'], ['進度の差はアプリで先に', '学校で扱う範囲が入試に足りないことがあります。英語と数学は、学校を待たずに単元を進めます。'], ['卒業の年を確かめる', '3年で卒業できるかは、学校と単位の取り方によります。受ける年とずれていないか、先生に確かめてください。']],
  tsu: [['レポートの日を決める', 'レポートの分は、受験勉強の時間から先に引いてあります。ためずに、毎週同じ日に出すのが安全です。'], ['スクーリングと試験の日を空ける', '登校や試験で勉強できない日は、計画で「休む」にすると、その日を空けて配分を組み直します。'], ['朝の始まりを決める', '1日の区切りがないので、始める時刻だけは毎日同じにします。'], ['模試は自分で申し込む', '学校でまとめて受けないときは、会場で受けられる模試を、年に数回入れておきます。']],
  kou: [['認定試験を先に', '出願に間に合うように、必要な科目を早めに取り終えます。日程と科目は、文部科学省の案内で確かめてください。'], ['認定の勉強を土台に使う', '英語・数学・国語は、受験勉強の基礎の段階と重なります。'], ['模試は自分で申し込む', '会場で受けられる模試を、年に数回入れておきます。']],
  sotsu: [['弱い教科から始める', '前の年の成績を見て、点の落ちた単元から直します。'], ['1日を3つに分ける', '午前・午後・夜で教科を変えると、長い時間でも続きます。']],
  chu: [['中学の範囲を先に終える', '高校受験の勉強が、そのまま大学受験の土台になります。'], ['英語と数学だけ先へ', '余裕があれば、高校の範囲に少し入ります。']],
};
