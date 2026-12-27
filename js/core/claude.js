// Claudeとつなぐ計画: いまの記録から相談の文を作り、返ってきた計画を調べて取りこむ(画面には依存しない)。通信はしない
import { state, save, today, at, addDays, between, isDate } from './store.js';
import { APPS, APP, UNIT, LINES, ENTRY, summary, scope, mastery, weak, missed, due, secOf, appMocks } from './apps.js';
import { legNow, week, bookToday, events } from './plan.js';
import { CAUSE, SUBJ, realMocks, causes } from './score.js';
import { dueNotes } from './kit.js';
import * as auto from './auto.js';
import { master, monthOf, nameOf, doneOf } from './master.js';
export const LIMIT = 14, W = ['日', '月', '火', '水', '木', '金', '土'];
/** 相談の種類 [名前, 説明, 日数, 頼むこと] */
export const ASK = {
  week: ['1週間の計画', 'きょうから7日分', 7, 'きょうから7日分の、毎日の学習計画を立ててください。'],
  two: ['2週間の計画', '14日分をまとめて', 14, 'きょうから14日分の、毎日の学習計画を立ててください。'],
  mock: ['模試のあとの立て直し', '落とした所から7日分', 7, '直近の模試の結果とまちがいの原因を読みとり、立て直しのための7日分の計画を立ててください。何を先に直すか、理由も教えてください。'],
  test: ['定期テストの対策', 'テストの日まで', 14, '次の定期テストに向けた計画を、テストの日まで(長くても14日分)立ててください。範囲が分からなければ、先に私に聞いてください。'],
  talk: ['相談だけ', '計画は変えない', 0, '受験勉強の相談に乗ってください。'],
};
/** 送る内容 [名前, 最初から入れるか] */
export const PARTS = { prog: ['進み具合と弱点', 1], mock: ['模試の成績', 1], goal: ['志望校', 1], ev: ['予定', 1], book: ['紙の教材', 1] };
const pc = x => Math.round(x * 100) + '%', on = () => APPS.filter(a => state().set.on.includes(a.id)), day = d => `${d}(${W[at(d).getDay()]})`, one = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const uTxt = u => `${u.id}=${u.name}`;
/** 単元の候補。返事で使える id は、ここに出したものにかぎらない */
function units(id) { const M = missed(id).slice(0, 5).map(x => x.u), K = weak(id, 6).map(x => x.u).filter(u => !M.includes(u)), min = Math.min(...scope(id).filter(u => !mastery(u).tried).map(u => u.st)), N = scope(id).filter(u => u.st === min && !mastery(u).tried).slice(0, 12); return { M, K, N }; }
/** Claudeに送る文 */
export function prompt({ kind = 'week', wish = '', parts = Object.fromEntries(Object.entries(PARTS).map(([k, x]) => [k, !!x[1]])) } = {}, d = today()) {
  const s = state(), [, , n, what] = ASK[kind], leg = legNow(d), o = [], sec = (t, L) => { L = L.filter(Boolean); if (L.length) o.push(`## ${t}\n${L.map(x => '- ' + x).join('\n')}`); };
  o.push(`あなたは、大学受験の学習計画を一緒に考える相談相手です。下の記録は、私が使っている学習アプリ「Astrolabe」が書き出したものです。\n\n${what}`); if (one(wish)) o.push(`## 私の希望\n${String(wish).trim().slice(0, 1000)}`);
  sec('いま', [`きょうは ${day(d)}`, s.set.exam && `本番は ${s.set.exam}(あと${between(d, s.set.exam)}日)${s.set.ct ? '。共通テストも受ける' : ''}`, leg && `いまの時期の目安: ${leg.name}。${leg.aim}`, `使う教科: ${on().map(a => `${a.subj}(${a.id})`).join('、')}`, ...['hist', 'sci'].filter(k => s.set.subs[k].length && s.set.on.includes(k)).map(k => `${APP[k].subj}で受ける科目: ${s.set.subs[k].map(l => LINES[k][l]).join('、')}`)]);
  if (n) sec('使える時間', Array.from({ length: n }, (_, i) => addDays(d, i)).filter(x => !s.set.exam || x <= s.set.exam).map(x => `${day(x)}: ${s.off[x] ? 'おやすみ(何も入れない)' : (s.set.mins[at(x).getDay()] || 0) + '分'}`));
  if (parts.goal) sec('志望校', s.goals.map(g => `${one(g.name)}${g.date ? `(${g.date})` : ''}`));
  if (parts.goal && auto.active()) { const p = auto.build(), m = auto.me(); if (!p.need.length) sec('学力と環境', [`学校: ${auto.FORM[m.kind][0]}`, `いまの偏差値: 約${p.n.dev}${{ hs: '(高校の偏差値からの推定)', jm: '(高校受験の模試からの推定)', none: '(まだ測っていないので仮の数字)' }[p.n.by] || ''}`, `第1志望の目標の偏差値: ${p.t.dev}(差 ${p.gap})`]); sec('私の事情', auto.answers().map(([a, b]) => `${a}: ${one(b)}`)); }
  if (parts.mock) { const R = realMocks().slice(-3).reverse(); sec('現実の模試(新しい順)', R.map(m => `${m.date} ${one(m.name)}: ${m.rows.filter(r => r.score !== '' || r.dev).map(r => `${SUBJ[r.s][0]}${r.score !== '' ? ` ${r.score}/${r.max}点` : ''}${r.dev ? ` 偏差値${r.dev}` : ''}`).join('、')}${parts.goal && m.judge?.some(j => j.j) ? `。判定 ${m.judge.filter(j => j.j).map(j => `${one(j.name)} ${j.j}`).join('、')}` : ''}${m.todo?.some(t => !t.done) ? `。まだ直していない問題 ${m.todo.filter(t => !t.done).map(t => `${APP[t.s]?.subj} ${one(t.text)}`).join('、')}` : ''}`)); sec('アプリで解いた模試(教科ごとに最新)', on().map(a => { const m = appMocks(a.id).filter(x => x.kind !== 'part').at(-1); return m && `${a.subj}: ${one(m.name)} ${m.score}/${m.max}点(${m.d})`; })); const c = causes(); if (c.length) sec('模試でのまちがいの原因', [c.map(([k, v]) => `${CAUSE[k]} ${v}問`).join('、')]); }
  if (parts.prog) { const P = Array.from({ length: 7 }, (_, i) => addDays(d, -i)); sec('教科ごとの進み具合', on().map(a => { const x = summary(a.id); return `${a.subj}: 定着度${pc(x.m)}、手をつけた単元${x.tried}/${x.total}、復習の時期が来た問題${due(a.id)}件、この7日の学習${Math.round(P.reduce((t, y) => t + secOf(a.id, y), 0) / 60)}分`; }).concat(dueNotes(d).length ? `紙のまちがいノートの見直し: ${dueNotes(d).length}件` : '')); }
  if (parts.prog && master()) { const m = monthOf(d); sec('全体計画の今月分(まだのもの)', on().map(a => { const L = master().items.filter(x => x.s === a.id && x.m === m && !doneOf(x)); return L.length && `${a.subj}: ${L.slice(0, 12).map(x => one(nameOf(x)) + (x.n > 1 ? `${x.n}回` : '')).join('、')}${L.length > 12 ? ` ほか${L.length - 12}件` : ''}`; })); }
  if (parts.ev) sec('予定', events().filter(e => e.date >= d && between(d, e.date) <= 120 && (parts.goal || !(e.auto && e.name !== '大学入学共通テスト'))).slice(0, 10).map(e => `${day(e.date)} ${one(e.name)}`));
  if (parts.book) sec('紙の教材', s.books.filter(b => b.done < b.total).map(b => { const q = bookToday(b, d); return `${APP[b.s].subj}「${one(b.name)}」 ${b.done}/${b.total}${b.unit}${b.by ? `、${b.by}までに終えたい(1日${q.n}${b.unit}の計算)` : ''}`; }));
  if (!n) { o.push('まず、いちばん大事だと思うことを教えてください。分からないことは、先に私に聞いてください。'); return o.join('\n\n'); }
  sec('アプリの単元(id=名前)', on().flatMap(a => { const { M, K, N } = units(a.id); return [M.length && `${a.id} 模試やノートで落とした: ${M.map(uTxt).join('、')}`, parts.prog && K.length && `${a.id} 弱い: ${K.map(uTxt).join('、')}`, N.length && `${a.id} まだ手をつけていない: ${N.map(uTxt).join('、')}`]; }));
  const ex = on()[0]?.id || 'math', eu = units(ex), u = (eu.M[0] || eu.K[0] || eu.N[0] || scope(ex)[0]).id;
  o.push(`## 返事の形\nまず、計画のねらいを短く説明してください。足りないことがあれば、計画を作る前に2つまで質問してかまいません。計画ができたら、返事の最後に、次の形のコードを1つだけ入れてください。私がこのアプリに貼りつけて読みこみます。\n\n\`\`\`json\n${JSON.stringify({ astrolabe: 1, title: '計画の名前(20字まで)', note: 'ねらいをひとことで(100字まで)', days: [{ d, items: [{ s: ex, min: 30, k: 'unit', u, text: 'すること(30字まで)' }] }] }, null, 1)}\n\`\`\`\n\n決まり:\n- d は ${d} から ${addDays(d, n - 1)} までの日付。おやすみの日は入れない。1日の合計は、使える時間をこえない。\n- s は ${on().map(a => a.id).join(' / ')} のどれか。min は分で、10〜180。\n- k は unit(アプリの単元。u に上の id を書く)、rev(アプリの復習)、mock(アプリの模試)、paper(紙の教材やノート)のどれか。unit 以外は u を書かない。\n- 1日の教科は4つまで。復習の時期が来た問題がある教科は、先に rev を入れる。`);
  return o.join('\n\n');
}

/* ---------- 返事を読む ---------- */
/** 文の中から、対応するかっこで終わる { … } を全部とり出す。文字列の中のかっこは数えない */
function blocks(t) { const o = []; for (let i = t.indexOf('{'); i >= 0; i = t.indexOf('{', i + 1)) { let n = 0, q = false; for (let j = i; j < t.length; j++) { const c = t[j]; if (q) { if (c === '\\') j++; else if (c === '"') q = false; } else if (c === '"') q = true; else if (c === '{') n++; else if (c === '}' && !--n) { o.push(t.slice(i, j + 1)); i = j; break; } } } return o; }
const loose = t => { for (const f of [x => x, x => x.replace(/,\s*([}\]])/g, '$1')]) try { return JSON.parse(f(t)); } catch { /* 次の読み方へ */ } return null; };
const cut = (x, n) => typeof x === 'string' || typeof x === 'number' ? [...one(x)].slice(0, n).join('') : '';
/** 返事を調べて、入れられる形にする。{ plan, skip 使えなかった項目の説明 } か { err } */
export function parse(text, d = today()) {
  const t = String(text || '').slice(0, 200000), B = [t, t.replace(/[“”]/g, '"')].flatMap(blocks).map(loose).filter(x => x && typeof x === 'object' && Array.isArray(x.days)), j = B.filter(x => x.astrolabe).at(-1) || B.at(-1);
  if (!j) return { err: /astrolabe|"days"/.test(t) ? '計画のコードが途中で切れているようです。返事の最後までコピーしてください。' : '計画のコードが見つかりませんでした。Claudeに「計画を、最初に頼んだ形のコードで出して」と伝えてください。' };
  const s = state(), skip = new Set(), days = {}, end = addDays(d, LIMIT - 1);
  for (const x of j.days) {
    const k = x?.d; if (!isDate(k) || !Array.isArray(x.items)) { skip.add('日付が読めない日'); continue; } if (k < d) { skip.add('過ぎた日'); continue; } if (k > end || (s.set.exam && k > s.set.exam)) { skip.add(`${LIMIT}日より先か、本番より後の日`); continue; } if (s.off[k]) { skip.add('おやすみの日'); continue; }
    for (const y of x.items.slice(0, 12)) {
      if (!Object.hasOwn(APP, y?.s) || !s.set.on.includes(y.s)) { skip.add('使っていない教科'); continue; } const min = Math.round(+y.min / 5) * 5; if (!(min >= 5)) { skip.add('時間が読めない課題'); continue; }
      let K = ['unit', 'rev', 'mock', 'paper'].includes(y.k) ? y.k : y.u ? 'unit' : 'paper'; const u = K === 'unit' && Object.hasOwn(UNIT, `${y.s}:${y.u}`) ? UNIT[`${y.s}:${y.u}`] : null; if (K === 'unit' && !u) { K = 'paper'; skip.add('アプリにない単元(文だけ残しました)'); }
      const it = { s: y.s, min: Math.min(180, min), k: K, text: cut(y.text, 40) }; if (u) it.u = u.id; (days[k] ||= []).push(it);
    }
  }
  if (!Object.keys(days).length) return { err: '入れられる日がありませんでした。日付がきょうより後になっているか、Claudeに確かめてもらってください。' }; const over = Object.keys(days).filter(k => total(days[k]) > (s.set.mins[at(k).getDay()] || 0) + 10).sort();
  return { plan: { title: cut(j.title, 24) || 'Claudeの計画', note: cut(j.note, 140), days }, skip: [...skip], over };
}
export const total = L => L.reduce((a, x) => a + x.min, 0);
/** いまの計画に入れる。同じ日は入れかえ、それより前の日は残す */
export function apply(p, d = today()) { const s = state(), old = s.ai?.days || {}, days = Object.fromEntries(Object.entries(old).filter(([k]) => k < d && between(k, d) <= 60)); s.ai = { t: Date.now(), title: p.title, note: p.note, days: { ...days, ...p.days } }; save(); return s.ai; }
/** きょうから先を、おまかせの計画にもどす */
export function clear(d = today()) { const s = state(); if (!s.ai) return; s.ai = { t: Date.now(), title: '', note: '', days: Object.fromEntries(Object.entries(s.ai.days).filter(([k]) => k < d)) }; save(); }
/** 生きている計画。きょうから先の日がなければ null */
export function active(d = today()) { const a = state().ai; if (!a) return null; const D = Object.keys(a.days).filter(k => k >= d).sort(); return D.length ? { ...a, from: D[0], to: D.at(-1), D } : null; }
