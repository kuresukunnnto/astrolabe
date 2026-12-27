// 全教科の受験計画。本番の日・曜日ごとの時間・教科の配分から、1週間の割りふりと今日の課題を毎回計算する(画面には依存しない)
import { state, today, at, iso, addDays, between, monday, checked } from './store.js';
import { APPS, UNIT, ENTRY, due, nextUnit, weak, missed, secOf, appMocks, dayOf } from './apps.js';
import { latestReal } from './score.js';
import * as auto from './auto.js';
/** 共通テストの1日目。1月13日以降の最初の土曜日 */
export const ctDate = y => { const d = new Date(y, 0, 13); d.setDate(13 + (6 - d.getDay() + 7) % 7); return iso(d); };
/** 受験の年(1〜3月に受ける年)。4月以降の日付なら次の年 */
export const examYear = s => { const d = at(s); return d.getMonth() >= 3 ? d.getFullYear() + 1 : d.getFullYear(); };
/** 共通テストの1日目。自分で入れた日が本番の年のものなら、それを使う。受けないときや、本番より後になるときは空 */
export const ctOf = (set = state().set) => { if (!set.exam || !set.ct) return ''; const y = examYear(set.exam), d = set.ctd && examYear(set.ctd) === y ? set.ctd : ctDate(y); return d <= set.exam ? d : ''; };
/** 航路の区間 [名前, 終わりの日, ねらい, 教科ごとの重み, 教科ごとのひとこと] */
export function legs(set = state().set) {
  if (!set.exam) return []; const y = examYear(set.exam), ct = ctOf(set) || ctDate(y);
  const L = [
    ['中学範囲を固める', `${y - 3}-03-31`, '高校で使う土台の穴を、先に全部ふさぐ時期です。', { math: 4, eng: 4, jpn: 2, hist: 2, sci: 1, info: 0 }, { math: '中学の総点検で弱い型をつぶす', eng: '中1・2の文法から中3の長文へ', jpn: '口語文法と、やさしい文章を読み切る', hist: '中学の地理・歴史・公民を1周', sci: '中学理科の弱い単元だけ' }],
    ['高1 英数国の土台', `${y - 2}-03-31`, '時間のかかる英語と数学に、いちばん多く使う時期です。', { math: 4, eng: 4, jpn: 3, hist: 1, sci: 1, info: 0 }, { math: '数I・Aを例題から発展まで', eng: '高1の文法と、週に3本の長文', jpn: '古典文法と句形を先に終わらせる', hist: '授業の範囲をその週のうちに確かめる', sci: '授業の復習' }],
    ['高2 英数国を仕上げる', `${y - 1}-03-31`, '高2の終わりに、共通テスト型の英数国で7割に届くのが目安です。', { math: 4, eng: 4, jpn: 3, hist: 2, sci: 1, info: 1 }, { math: '数II・B・Cを標準まで', eng: '共通テスト型と標準の長文', jpn: '古文・漢文を標準まで', hist: '世界史などの通史を始める', sci: '2科目を決めて、1周する', info: 'プログラミングの基本' }],
    ['高3 春夏 全科目を1周', `${y - 1}-08-31`, '通史を夏のうちに終え、苦手を残さない時期です。', { math: 3, eng: 4, jpn: 3, hist: 4, sci: 2, info: 1 }, { math: '発展の型と、二次の大問に入る', eng: '難関の長文、要約と英作文', jpn: '記述の答え方を身につける', hist: '通史を終わらせ、短い論述へ', sci: '満点ねらいの問題へ', info: '4分野を1周' }],
    ['高3 秋 二次の演習', `${y - 1}-11-30`, '時間を計って書く練習と、過去問が中心です。', { math: 4, eng: 4, jpn: 3, hist: 4, sci: 1, info: 1 }, { math: '二次型の大問を時間を計って', eng: '二次型の通しと、リスニング', jpn: '二次型の記述を毎週', hist: '論述を毎週書いて採点', sci: '大問ごとの練習', info: '第3問・第4問の練習' }],
    ['共通テスト直前', addDays(ct, 1), '全科目を、本番と同じ時間で回す時期です。', { math: 3, eng: 3, jpn: 3, hist: 3, sci: 3, info: 3 }, { math: '共テ型を70分で', eng: 'リーディングとリスニングを交互に', jpn: '時間配分を固める', hist: '共テ型と、まちがいの単元', sci: '2科目60分で', info: '60分で通す' }],
    ['二次直前', set.exam, '志望校の過去問と、書いた答案の直しにしぼります。', { math: 4, eng: 4, jpn: 3, hist: 4, sci: 0, info: 0 }, { math: '過去問と、解けなかった型', eng: '過去問と、英作文の型', jpn: '過去問と、記述の直し', hist: '過去問と、書けなかったテーマ' }],
  ].filter(x => set.ct || !x[0].startsWith('共通'));
  if (['kou', 'sotsu'].includes(set.me?.kind)) for (const x of L) { x[0] = x[0].replace(/^高[123] /, ''); x[2] = x[2].replace('高2の終わりに、', ''); } // 学年で数えない人
  if (!set.ct) L.at(-1)[0] = '本番直前'; const o = []; let from = '';
  for (const [name, end, aim, w, tip] of L) { const e = end > set.exam ? set.exam : end; if (from && e < from) continue; o.push({ name, from, to: e, aim, w, tip }); from = addDays(e, 1); if (e === set.exam) break; }
  if (o.at(-1).to < set.exam) o.at(-1).to = set.exam; return o;
}
export const legNow = (d = today(), set = state().set) => { const L = legs(set); return L.find(x => d <= x.to) || L.at(-1) || null; };
/** 教科の配分。自分で決めていなければ、いまの区間の重みに、模試でへこんでいる教科を足す */
export function weights(d = today(), s = state()) {
  const base = s.set.w || legNow(d, s.set)?.w || { math: 3, eng: 3, jpn: 2, hist: 2, sci: 1, info: 1 }, o = Object.fromEntries(APPS.map(a => [a.id, s.set.on.includes(a.id) ? base[a.id] ?? 0 : 0]));
  if (!s.set.w && auto.active(s)) { for (const a of APPS) if (o[a.id] > 0) o[a.id] = Math.max(1, Math.min(7, o[a.id] + auto.adj(a.id, s)[0])); } // 学力からプラン
  else if (!s.set.w) { const L = APPS.filter(a => o[a.id] > 0).map(a => [a.id, latestReal(a.id)?.dev]).filter(x => x[1]); if (L.length > 1) { const avg = L.reduce((a, x) => a + x[1], 0) / L.length; for (const [id, v] of L) if (v <= avg - 3) o[id] += 1; } }
  return o;
}
/** その日の、Claudeと立てた計画。おやすみの日と本番のあとは使わない */
const aiDay = (d, s) => { const L = s.ai?.days?.[d]?.filter(y => s.set.on.includes(y.s)); return L?.length && !s.off[d] && !(s.set.exam && d > s.set.exam) ? L : null; };
const BLOCK = 30;
/** 1週間の割りふり。30分ずつ、配分に対していちばん遅れている教科へ渡す。同じ条件なら結果はいつも同じ */
export function week(from = monday(today()), s = state()) {
  const D = Array.from({ length: 7 }, (_, i) => addDays(from, i)), w = weights(from <= today() && today() <= D[6] ? today() : from, s), sum = Object.values(w).reduce((a, b) => a + b, 0), got = {}; let used = 0;
  const days = D.map(d => ({ d, cap: s.off[d] || (s.set.exam && d > s.set.exam) ? 0 : +s.set.mins[at(d).getDay()] || 0, items: [] })); if (!sum) return days;
  for (const x of days) {
    const P = aiDay(x.d, s); // Claudeと立てた計画がある日は、それを使う
    if (P) { for (const y of P) { const it = x.items.find(i => i.id === y.s); if (it) { it.min += y.min; it.plan.push(y); } else x.items.push({ id: y.s, min: y.min, plan: [y] }); got[y.s] = (got[y.s] || 0) + y.min; used += y.min; } x.cap = P.reduce((a, y) => a + y.min, 0); x.ai = 1; continue; }
    const kinds = Math.max(1, Math.min(4, Math.round(x.cap / 45))); let left = x.cap;
    while (left >= 10) {
      const b = left < BLOCK * 1.5 ? left : BLOCK, L = Object.keys(w).filter(k => w[k] > 0), cur = Object.fromEntries(x.items.map(i => [i.id, i.min])), n = x.items.length;
      const v = k => (used + b) * w[k] / sum - (got[k] || 0) - (cur[k] ? (cur[k] >= 90 ? 999 : cur[k] * .6) : n >= kinds ? 400 : 0), id = L.sort((p, q) => v(q) - v(p) || w[q] - w[p])[0];
      const it = x.items.find(i => i.id === id); if (it) it.min += b; else x.items.push({ id, min: b }); got[id] = (got[id] || 0) + b; used += b; left -= b;
    }
    x.items.sort((p, q) => w[q.id] - w[p.id]); // 重い教科から先に
  }
  return days;
}
/** 手持ちの教材の、きょうの分 */
export function bookToday(b, d = today()) {
  const before = Object.keys(b.log || {}).filter(x => x < d).sort().at(-1), start = b.log?.[d] !== undefined ? (before ? b.log[before] : b.from || 0) : b.done, days = Math.max(1, b.by ? between(d, b.by) + 1 : 30), n = Math.max(0, Math.min(b.total - start, Math.ceil((b.total - start) / days)));
  return { from: start, to: start + n, n, left: b.total - b.done, late: !!b.by && b.by < d && b.done < b.total, ok: b.done >= start + n, days };
}
/** いちばん新しい共通テスト型から何日たったか */
const sinceMock = id => { const L = appMocks(id).filter(m => m.kind === 'ct'); return L.length ? between(L.at(-1).d, today()) : 999; };
/** Claudeと立てた計画の課題 */
export function planned(id, L) {
  const o = L.map(y => { const u = UNIT[id + ':' + y.u], note = `${y.min}分${y.text && (u || y.k !== 'paper') ? '・' + y.text : ''}`; return y.k === 'rev' ? { k: 'rev', name: '復習', note, go: 'review' } : y.k === 'mock' ? { k: 'mock', name: 'アプリの模試', note, go: ENTRY[id][0][2] } : u ? { k: 'ai', name: u.name, note, go: 'u-' + u.id } : { k: 'paper', name: y.text || '紙の教材', note, go: '' }; });
  const n = due(id); if (n && !o.some(x => x.k === 'rev')) o.push({ k: 'rev', name: `復習 ${n}件`, note: '時間があまったら', go: 'review' }); return o;
}
/** 教科ごとの、きょうの具体的な課題。最初の1つがおすすめ */
export function steps(id, min, d = today()) {
  const o = [], n = due(id), u = nextUnit(id), x = missed(id)[0], w = weak(id, 6).filter(y => y.u !== x?.u), day = Math.floor(at(d) / 864e5), s = state().set, left = s.exam ? between(d, s.exam) : 9999;
  const low = left > 240 && (auto.level(id) ?? 9) <= 1; // 土台の段階では、通しの模試より単元を先に
  if (min >= 60 && left < 420 && !low && sinceMock(id) >= (left < 90 ? 7 : 21)) o.push({ k: 'mock', name: '共通テスト型の模試', note: '時間を計って、直しまでで1セット', go: { math: 'kyo', eng: 'mock-kr1', jpn: 'kt', hist: 'kt', sci: 'kyo', info: 'mock-m1' }[id] });
  if (n) o.push({ k: 'rev', name: `復習 ${n}件`, note: '押すと、そのまま始まります', go: 'review' });
  if (x) o.push({ k: 'mis', name: x.u.name, note: `「${x.from}」で落とした単元`, go: 'u-' + x.u.id });
  if (u && u !== x?.u) o.push({ k: 'unit', name: u.name, note: `${u.era ? u.era + '・' : ''}新しい単元`, go: 'u-' + u.id });
  if (w.length && (!u || day % 2 === 0)) { const x = w[day % w.length].u; o.push({ k: 'weak', name: x.name, note: '弱い単元をもう一度', go: 'u-' + x.id }); }
  if (!o.length) o.push({ k: 'free', name: '好きな演習', note: '計画の単元はひと通り終わっています', go: 'drill' }); return o.slice(0, min >= 45 ? 3 : 2);
}
export function tasks(d = today()) {
  const s = state(), x = week(monday(d)).find(y => y.d === d), T = (x?.items || []).map(i => { const sec = secOf(i.id, d), key = `${d}:${i.id}`; return { type: 'app', key, id: i.id, min: i.min, sec, n: dayOf(i.id, d).n, done: checked(key) || sec >= i.min * 48, ai: !!i.plan, steps: i.plan ? planned(i.id, i.plan) : steps(i.id, i.min, d) }; });
  for (const b of s.books) { const q = bookToday(b, d); if (b.done < b.total || b.log?.[d] !== undefined) T.push({ type: 'book', key: `${d}:b-${b.id}`, id: b.s, b, q, done: q.ok }); } return { off: !!s.off[d], cap: x?.cap || 0, list: T };
}
/** 予定。自分で入れたものに、本番と共通テストを足す */
export function events(s = state()) { const o = s.ev.map(e => ({ ...e })); if (s.set.exam) { { const c = ctOf(s.set); if (c && c < s.set.exam) o.push({ id: '', date: c, name: '大学入学共通テスト', kind: 'exam', auto: 1 }); } o.push({ id: '', date: s.set.exam, name: s.goals[0] ? `${s.goals[0].name} 本番` : '本番', kind: 'exam', auto: 1 }); } for (const g of s.goals.slice(1)) if (g.date) o.push({ id: '', date: g.date, name: g.name, kind: 'exam', auto: 1 });
  // 出願の表に入れた日。同じ本番がもうあれば重ねない
  const add = (date, name, kind) => { if (date) o.push({ id: '', date, name, kind, auto: 1 }); };
  for (const x of s.apply) { if (!x.sent) add(x.close, `${x.name} 出願の締切`, 'apply'); if (!(x.kind === 'ct' && o.some(e => e.name === '大学入学共通テスト')) && x.kind !== 'kr' && !o.some(e => e.kind === 'exam' && e.date === x.exam && (e.name.includes(x.name) || x.name.includes(e.name.replace(' 本番', ''))))) add(x.exam, `${x.name} 試験`, 'exam'); add(x.result, `${x.name} 発表`, 'apply'); add(x.pay, `${x.name} 入学手続きの締切`, 'apply'); }
  return o.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0); }
