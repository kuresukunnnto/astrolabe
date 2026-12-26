// 6つのアプリをつなぐ計算: つながる単元、まちがいと単元の結びつけ、きょうのコース(画面には依存しない)
import { LINKS } from '../data/links.js';
import { state, save, today, put, find } from './store.js';
import { APPS, APP, UNIT, UNITS, LINES, read, scope, mastery, due, dayOf } from './apps.js';
import { tasks } from './plan.js';
import { dueNotes } from './kit.js';
export const GROUPS = LINKS.map(([id, name, why, L]) => ({ id, name, why, units: L.map(k => UNIT[k]).filter(Boolean) }));
const BY = {}; for (const g of GROUPS) for (const u of g.units) (BY[u.app + ':' + u.id] ||= []).push(g);
export const groupsOf = (app, id) => BY[app + ':' + id] || [];
/** 見せてよい単元か。使わない教科と、選んでいない科目は出さない */
const usable = () => { const on = state().set.on, ok = new Set(on.flatMap(a => scope(a).map(u => a + ':' + u.id))); return u => ok.has(u.app + ':' + u.id); };
/** 組の中で、いま見せる単元 */
export const shown = (g, ok = usable()) => g.units.filter(ok);
/** 使う教科だけで見て、2教科以上がつながる組。app を渡すと、その教科がふくまれるものだけ */
export const groups = app => { const ok = usable(); return GROUPS.map(g => ({ ...g, units: shown(g, ok) })).filter(g => new Set(g.units.map(u => u.app)).size > 1 && (!app || g.units.some(u => u.app === app))); };
/** その単元から行ける、ほかの単元 */
export const linked = (app, id) => { const ok = usable(); return groupsOf(app, id).map(g => ({ ...g, units: shown(g, ok).filter(u => !(u.app === app && u.id === id)) })).filter(g => g.units.some(u => u.app !== app)); };

/** 最近さわった単元 [単元, 時刻]。新しい順 */
export function recent(days = 7, now = Date.now()) {
  const m = new Map(); for (const a of APPS) { const r = read(a.id); if (r) for (const [k, v] of Object.entries(r.skills)) { const t = +v?.t || 0, u = UNIT[a.id + ':' + k.split('.')[0]]; if (u && t > now - days * 864e5 && t <= now + 6e4 && t > (m.get(u) || 0)) m.set(u, t); } }
  return [...m].sort((a, b) => b[1] - a[1]);
}
/** 最近の勉強から、ほかの教科の単元へのおすすめ。同じ単元は1度だけ、まだ固まっていないものだけ */
export function nextLinks(n = 3) {
  const ok = usable(), seen = new Set(recent().map(([u]) => u)), o = [], used = new Set(); for (const [from] of recent()) for (const g of groupsOf(from.app, from.id)) { if (used.has(g.id)) continue; const L = g.units.filter(u => u.app !== from.app && !seen.has(u) && ok(u)).map(u => ({ u, m: mastery(u).m })).filter(x => x.m < .75).sort((a, b) => a.m - b.m); if (!L.length) continue; used.add(g.id); seen.add(L[0].u); o.push({ from, to: L[0].u, g }); if (o.length >= n) return o; } return o;
}

/* ---------- まちがいと単元 ---------- */
const clean = s => String(s || '').normalize('NFKC').replace(/第?\s*[0-9]+\s*(問|番|章|講|回)|p\.?\s*[0-9]+|[0-9()\s.,、。・「」]+/g, ' ');
const lcs = (a, b) => { let best = ''; for (let i = 0; i < a.length; i++) for (let j = i + best.length + 1; j <= a.length; j++) { const s = a.slice(i, j); if (/\s/.test(s) || !b.includes(s)) break; best = s; } return best; };
/** よく使う言い方 → 単元 */
export const ALIAS = { math: { 三角比: 'h-trig1', 余弦定理: 'h-trig1', 正弦定理: 'h-trig1', 放物線: 'h-quadfn', 順列: 'h-count', 対数: 'h-exp', 接線: 'h-diff', 面積: 'h-int', 漸化式: 'h-seq', 内積: 'h-vec', 整数: 'h-integer', 不定方程式: 'h-integer', 軌跡: 'h-coord', 必要条件: 'h-set', 分散: 'h-data', 相関: 'h-data', 仮説検定: 'h-stat' }, eng: { 分詞: 'g-part', 完了: 'g-verb', 不定詞: 'g-to', 関係代名詞: 'g-rel', 関係副詞: 'g-relad', 倒置: 'g-inv', 要約: 's-sum1', 和訳: 's-tra1', 英作文: 'c-essay', 比較: 'g-comp' }, jpn: { 敬語: 'b-kkeigo', 係り結び: 'b-kjoshi', 和歌: 'b-kwaka', 古文単語: 'b-ktango', 識別: 'b-kshiki', 反語: 'b-hgimon', 使役: 'b-hshieki', 再読文字: 'b-hsai', 漢字: 'b-t6', 要約: 'c-yoyaku', 文学史: 'b-gbungaku' }, hist: { 冷戦: 'w-cold', フランス革命: 'w-rev', 宗教改革: 'w-age', 十字軍: 'w-europe1', 憲法: 'c-const', 気候: 'g-clim' }, sci: { mol: 'c-mol', モル: 'c-mol', pH: 'c-acid', 遺伝: 'b-gene', 免疫: 'b-imm1', 電池: 'c-metal', 遷移: 'b-suc', ホルモン: 'b-horm' }, info: { 並べかえ: 'p-sort', '2進法': 'd-bin', IPアドレス: 'n-ip', 著作権: 's-copy', 論理回路: 'p-logic', 待ち行列: 'p-prob', 暗号: 'n-cry' } };
/** 書いた言葉から、そのアプリの単元をさがす。確かなものから n 件 */
export function suggest(app, text, n = 3) {
  const raw = String(text || '').normalize('NFKC'), t = clean(raw), S = new Map(), up = (u, v) => { if (u && v > (S.get(u) || 0)) S.set(u, v); }; if (!raw.trim() || !UNITS[app]) return [];
  for (const [w, id] of Object.entries(ALIAS[app] || {})) if (w.length > 1 && raw.includes(w)) up(UNIT[app + ':' + id], 10 + w.length);
  for (const u of UNITS[app]) { const nm = clean(u.name), s = lcs(t, nm); if (s.replace(/[ぁ-ん]/g, '').length >= 2 && !/^(問題|基本|時代|世界|日本|関数|方程|定理|読み|文章|記述|現代|近代)$/.test(s)) up(u, s.length + s.length / nm.length + (u.st ? .5 : 0)); }
  const o = [...S].sort((a, b) => b[1] - a[1]); return o.filter(x => x[1] >= o[0][1] * .5).slice(0, n).map(([u]) => u);
}
/** kind は todo(模試の解き直し)か note */
export function setUnit(kind, id, i, u) { if (kind === 'note') { const x = find('notes', id); if (x) put('notes', { ...x, u }); } else { const m = find('mocks', id); if (m?.todo?.[i]) { m.todo[i].u = u; put('mocks', m); } } }
/** 選ぶための一覧 [分野, 単元の並び] */
export const pickList = app => { const G = new Map(); for (const u of UNITS[app] || []) { const k = u.chu || u.st === 0 && u.line !== 'j' ? '中学の範囲' : LINES[app][u.line]; if (!G.has(k)) G.set(k, []); G.get(k).push(u); } return [...G]; };

/* ---------- きょうのコース ---------- */
/** 1回の復習で出る、いちばん多い数。各アプリの review() と同じ */
export const REV = id => id === 'math' ? 15 : 20;
/** mode: day きょうの課題を順番に / rev 復習だけを全教科まとめて */
export function plan(mode = 'day') {
  const T = tasks().list.filter(x => x.type === 'app' && x.steps.length), on = state().set.on, L = [], rev = id => { const n = due(id); if (n) L.push({ id, k: 'rev', go: 'review', name: '復習', n: Math.min(REV(id), n) }); };
  if (mode === 'rev') { const O = [...new Set([...T.map(x => x.id), ...on])]; O.forEach(rev); return L; }
  for (const x of T) if (!x.done) { rev(x.id); for (const s of x.steps.filter(s => s.k !== 'rev' && s.go).slice(0, x.ai ? 9 : 1)) L.push({ id: x.id, k: s.k, go: s.go, name: s.name, n: 0 }); } return L;
}
const mark = x => { const d = dayOf(x.id); x.n0 = d.n; x.s0 = d.sec; };
export function start(mode) { const L = plan(mode); if (!L.length) return null; mark(L[0]); state().course = { d: today(), mode, i: 0, L }; save(); return L[0]; }
/** 進行中のコース。日が変わったら終わり */
export const course = () => { const c = state().course; return c && c.d === today() && Array.isArray(c.L) && c.i < c.L.length ? c : null; };
export const now = () => { const c = course(); return c ? c.L[c.i] : null; };
/** いまの1つで解いた数と時間。ok は、もう次へ進んでよいか */
export function progress(x = now()) { if (!x) return null; if (x.end) return x.end; const d = dayOf(x.id), n = Math.max(0, d.n - x.n0), sec = Math.max(0, d.sec - x.s0); return { n, sec, ok: x.k === 'rev' ? n >= x.n || !due(x.id) : n >= 8 || sec >= 600 }; }
/** 次へ。最後まで来たら null */
export function next() { const c = course(); if (!c) return null; const x = c.L[c.i]; x.end = progress(x); c.i++; if (c.i < c.L.length) mark(c.L[c.i]); save(); return c.L[c.i] || null; }
export const quit = () => { state().course = null; save(); };
/** 終わったコースのまとめ */
export function result() { const c = state().course; if (!c || c.d !== today() || c.i < c.L.length) return null; const E = c.L.map(x => x.end || { n: 0, sec: 0 }); return { L: c.L, n: E.reduce((a, x) => a + x.n, 0), sec: E.reduce((a, x) => a + x.sec, 0), notes: dueNotes().length }; }
export const hashOf = x => `a-${x.id}-${x.go}`;
export const nameOf = x => `${APP[x.id].subj}　${x.k === 'rev' ? `復習 ${x.n}問` : x.name}`;
