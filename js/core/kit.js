// 紙の勉強を助ける道具の計算: まちがいノート、過去問、出願の日程、参考書のおすすめ、カレンダー(画面には依存しない)
import { state, today, addDays, between, put, find } from './store.js';
import { legNow, examYear, events } from './plan.js';
import { BOOKS, UNIS } from '../data/books.js';

/* ---------- まちがいノート ---------- */
/** 次に見直すまでの日数。全部こえたら卒業 */
export const GAP = [1, 3, 7, 14, 30, 60];
export const addNote = x => put('notes', { ...x, lv: 0, due: addDays(today(), GAP[0]), log: [] });
export function review(id, good, d = today()) { const x = find('notes', id); if (!x) return null; const lv = good ? x.lv + 1 : 0; return put('notes', { ...x, lv, due: lv >= GAP.length ? '' : addDays(d, GAP[lv]), log: [...(x.log || []), [d, good ? 1 : 0]].slice(-20) }); }
export const dueNotes = (d = today()) => state().notes.filter(x => x.due && x.due <= d).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : a.t - b.t);

/* ---------- 過去問 ---------- */
/** 大学(試験)ごとに、年度×教科の表にする。同じ年を何度も解いたら、最新の得点率と回数を出す */
export function pastTable(L = state().past) {
  const G = new Map(); for (const x of [...L].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.t - b.t)) { const g = G.get(x.uni) || G.set(x.uni, { uni: x.uni, subs: new Set(), years: {} }).get(x.uni); g.subs.add(x.s); const c = (g.years[x.year] ||= {})[x.s] ||= { n: 0, first: null }; c.n++; c.id = x.id; c.pct = x.score / x.max * 100; c.first ??= c.pct; }
  return [...G.values()].map(g => ({ ...g, subs: [...g.subs], years: Object.entries(g.years).sort((a, b) => b[0] - a[0]) }));
}

/* ---------- 出願と併願 ---------- */
export const KIND = { ct: '共通テスト', ko: '国公立 前期', kk: '国公立 後期・中期', sh: '私立 一般', kr: '私立 共通テスト利用', su: '推薦・総合型' };
/** 2027年度の日程。共通テストは大学入試センター、国立大は国立大学協会の実施要領による */
export const R9 = { ct: { open: '2026-09-15', close: '2026-10-02', exam: '2027-01-16', fee: 18000 }, ko: { open: '2027-01-25', close: '2027-02-03', exam: '2027-02-25', result: '2027-03-10', pay: '2027-03-15' }, kk: { open: '2027-01-25', close: '2027-02-03', exam: '2027-03-12', result: '2027-03-24', pay: '2027-03-27' } };
export const seedOf = k => { const e = state().set.exam; return e && examYear(e) === 2027 ? R9[k] || {} : {}; };
const w = d => { const [, m, x] = d.split('-'); return `${+m}月${+x}日`; };
/** 気をつけること。試験日の重なり、続きすぎ、入学手続きの締切と発表の前後、出願の締切 */
export function warnings(L = state().apply, d = today()) {
  const o = [], E = L.filter(x => x.exam && x.kind !== 'kr').sort((a, b) => a.exam < b.exam ? -1 : 1), by = {}; for (const x of E) (by[x.exam] ||= []).push(x.name);
  for (const x of L) if (x.close && !x.sent && x.close >= d && between(d, x.close) <= 14) o.push(['due', `「${x.name}」の出願は、あと${between(d, x.close)}日で締め切りです。`]);
  for (const x of L) if (x.close && !x.sent && x.close < d && (!x.exam || x.exam >= d)) o.push(['due', `「${x.name}」の出願の締切(${w(x.close)})を過ぎています。出願ずみなら、印をつけてください。`]);
  for (const k in by) if (by[k].length > 1) o.push(['hit', `${w(k)}に、${by[k].map(n => `「${n}」`).join('と')}の試験が重なっています。`]);
  const D = Object.keys(by).sort(); let run = 1; D.forEach((x, i) => { run = i && between(D[i - 1], x) === 1 ? run + 1 : 1; if (run >= 3 && (i === D.length - 1 || between(x, D[i + 1]) !== 1)) o.push(['run', `${w(D[i - run + 1])}から${run}日続けて試験があります。間に休みを入れられないか、見直しましょう。`]); });
  for (const x of L) if (x.pay && x.kind !== 'ct') { const later = L.filter(y => y !== x && y.result && y.result > x.pay && y.name !== x.name); if (later.length) o.push(['pay', `「${x.name}」の入学手続きの締切(${w(x.pay)})は、${later.map(y => `「${y.name}」`).join('・')}の発表より前です。入学金${+x.ent ? (+x.ent).toLocaleString() + '円' : ''}を払うかどうか、先に決めておきましょう。`]); }
  return o;
}
export const cost = (L = state().apply) => ({ fee: L.reduce((a, x) => a + (+x.fee || 0), 0), ent: L.reduce((a, x) => a + (+x.ent || 0), 0) });
/** 当日の持ち物 */
export const BAG = [['card', '受験票(A4の白い紙に印刷したもの)'], ['id', '写真つきの身分証(学生証など)'], ['pen', '黒い鉛筆(H・F・HB)を多めに'], ['sha', 'シャープペンシル(メモ・計算用)'], ['era', 'プラスチックの消しゴムを2つ'], ['sharp', '小さな鉛筆削り'], ['clock', '時計(時刻を見る機能だけのもの)'], ['tissue', 'ティッシュ(中身だけを机に出す)・ハンカチ'], ['lunch', '昼食と飲み物、小さなおやつ'], ['warm', '脱ぎ着できる上着、カイロ'], ['money', '交通費と、帰りの分の残高'], ['route', '会場までの行き方と、遅れたときの別の道'], ['med', 'いつもの薬、替えのマスク'], ['note', '見直す用のまとめを1冊だけ']];
/** 2027年度の時間割 [名前, 始まり, 終わり, 教科, 科目が2つの人だけか] */
export const TIME = [['1日目', [['地理歴史・公民(2科目)', '9:30', '11:40', 'hist'], ['地理歴史・公民(1科目)', '10:40', '11:40', 'hist'], ['国語', '13:00', '14:30', 'jpn'], ['英語 リーディング', '15:20', '16:40', 'eng'], ['英語 リスニング', '17:20', '18:20', 'eng']]], ['2日目', [['理科(基礎2つは、この時間)', '10:40', '11:40', 'sci'], ['数学I・A', '13:00', '14:10', 'math'], ['数学II・B・C', '15:00', '16:10', 'math'], ['情報Ⅰ', '17:00', '18:00', 'info']]]];

/* ---------- 参考書 ---------- */
const LEG = ['中学範囲', '高1', '高2', '高3 春夏', '高3 秋', '共通テスト直前', '二次直前'];
export const legIndex = (l = legNow()) => l ? LEG.findIndex(x => l.name.startsWith(x)) : -1;
/** その教科の本。選んだ科目だけにしぼる */
export const booksOf = (s, subs = state().set.subs[s] || []) => BOOKS.filter(b => b.s === s && (!b.ln || !subs.length || subs.includes(b.ln)));
export const isNow = (b, i = legIndex()) => i >= 0 && b.leg[0] <= i && i <= b.leg[1];
/** 志望校・受ける試験・過去問の記録に、その大学があるか。「東大」のような短い名前にも気づく */
const SHORT = { 東京大学: '東大', 京都大学: '京大', 北海道大学: '北大', 名古屋大学: '名大', 大阪大学: '阪大', 九州大学: '九大', 一橋大学: '一橋', 早稲田大学: '早稲田', 慶應義塾大学: '慶應', 上智大学: '上智', 国際基督教大学: 'ICU', 横浜国立大学: '横国', 東京外国語大学: '東京外大', 関西学院大学: '関学', 立命館大学: '立命館', 同志社大学: '同志社' };
export const wants = (uni, s = state()) => { const k = SHORT[uni] || uni.replace(/大学$/, '大'); return [...s.goals, ...s.apply].some(x => { const n = norm(x.name || '').replace(/慶応/g, '慶應'); return n.includes(uni) || n.startsWith(k); }); };
export const wantUnis = () => UNIS.filter(u => wants(u.name));
const norm = s => String(s).normalize('NFKC').replace(/[\s・、,「」]/g, '');
/** もう教材に入っているか。手で入れた短い名前(鉄壁 など)にも気づく */
export const owned = (b, L = state().books) => L.find(x => x.bk === b.id || (x.s === b.s && norm(x.name).length > 1 && (norm(b.name).includes(norm(x.name)) || norm(x.name).includes(norm(b.name)))));
/** 教材に足すときの目標の日。いまの区間の終わりまで。近すぎるときは90日後 */
export const byDate = () => { const l = legNow(), d = today(); return l && between(d, l.to) >= 45 ? l.to : addDays(d, 90); };

/* ---------- カレンダー ---------- */
const fold = s => { const o = []; let l = '', n = 0; for (const c of s) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { o.push(l); l = ' '; n = 1; } l += c; n += b; } o.push(l); return o.join('\r\n'); };
/** 予定を、カレンダーアプリで読める形(iCalendar)にする */
export function ics(L = events().filter(e => e.date >= today()), now = new Date()) {
  const q = s => String(s).replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), h = s => { let x = 5381; for (const c of s) x = (x * 33 + c.codePointAt(0)) >>> 0; return x.toString(36); }, z = now.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Astrolabe//JP', 'CALSCALE:GREGORIAN', ...L.flatMap(e => ['BEGIN:VEVENT', `UID:${h(e.name)}-${e.date}@astrolabe`, `DTSTAMP:${z}`, `DTSTART;VALUE=DATE:${e.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, '')}`, `SUMMARY:${q(e.name)}`, 'END:VEVENT']), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
