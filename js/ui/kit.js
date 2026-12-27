// 道具: 参考書ガイド、まちがいノート、過去問、出願、集中タイマー
import { $, esc, icon, head, tabs, tabOf, md, ymd, far, form, ask, toast, saveFile, setTab, clock } from './dom.js';
import * as st from '../core/store.js';
import * as kt from '../core/kit.js';
import { APPS, APP, LINES } from '../core/apps.js';
import { legNow } from '../core/plan.js';
import { COVER, STAGE, CHECKED, BOOKS, UNIS, GROUP, PACKS } from '../data/books.js';
import { subjOpts } from './plan.js';
import { unitLine } from './link.js';
const S = st.state, on = () => APPS.filter(a => S().set.on.includes(a.id)), chipS = (k, cur, all) => `<div class="chips">${all ? `<button class="chip" data-${k}="" aria-pressed="${!cur}">すべて</button>` : ''}${on().map(a => `<button class="chip s-${a.id}" data-${k}="${a.id}" aria-pressed="${a.id === cur}">${a.subj}</button>`).join('')}</div>`;
const opts = (o, cur) => Object.entries(o).map(([k, n]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${n}</option>`).join('');
export const TOOLS = [['books', 'book', '参考書ガイド', '参考書と過去問集'], ['note', 'pen', 'まちがいノート', '紙の問題を、忘れたころに'], ['past', 'cal', '過去問', '年度と教科の表に'], ['apply', 'out', '出願と当日', '締切・費用・持ち物'], ['focus', 'clock', '集中タイマー', '25分や、本番の時間で']];
export const toolsHTML = () => `<ul class="kit">${TOOLS.map(([h, i, n, t]) => { const c = h === 'note' ? kt.dueNotes().length : 0; return `<li><a href="#${h}">${icon(i)}<div><b>${n}</b><span>${c ? `きょう見直す問題 ${c}件` : t}</span></div></a></li>`; }).join('')}</ul>`;

/* ---------- 参考書ガイド ---------- */
let bs = '', ug = '';
function bookCard(b, now) {
  const x = kt.owned(b), alt = b.or && BOOKS.find(y => y.id === b.or); return `<li class="s-${b.s}"><div class="bt">${b.core ? '<em class="cr">まずこれ</em>' : ''}${now ? '<em>いまの時期</em>' : ''}${b.uni ? `<em>${kt.wants(b.uni) ? '志望校　' : ''}${b.uni}</em>` : ''}</div><h4>${esc(b.name)}</h4><p class="ed">${esc(b.pub)}　${esc(b.ed)}${b.n ? `　${b.n}${esc(b.unit)}` : ''}</p><p>${esc(b.use)}</p>${alt ? `<p class="ed">「${esc(alt.name)}」と役割が重なります。1冊で十分です。</p>` : ''}<div class="row">${x ? `<span class="own">${icon('check')}教材に入っています</span>` : `<button class="btn sm" data-bkadd="${b.id}">教材に足す</button>`}<a class="btn sm gh2" href="${esc(b.url)}" target="_blank" rel="noopener">${b.find ? '書名で検索' : '本の情報'}</a></div></li>`;
}
const list = (L, f = () => 0) => `<ul class="bk">${L.map(b => bookCard(b, f(b))).join('')}</ul>`;
/** 多い所はたたんでおく */
const fold = (t, L, open) => L.length ? `<details class="fo"${open ? ' open' : ''}><summary>${t}<small>${L.length}冊</small></summary>${list(L)}</details>` : '';
export function books(main) {
  const O = on(), t = tabOf('books', 'b'); if (!O.some(a => a.id === bs)) bs = O[0]?.id || 'math'; const n = BOOKS.length + UNIS.length + PACKS.length;
  main.innerHTML = head('参考書ガイド', 'アプリで足りる所は任せて、本は必要な分だけ', true) + `<div class="wrap">${tabs('books', [['b', '参考書'], ['k', '過去問']], t)}${t === 'k' ? pastBooks() : refBooks()}
  <p class="lead">${n}点を載せています。書名・版・分量は${CHECKED}に、出版社や書店などのページで確かめました。買う前に、最新の版かどうかと、自分に読みやすいかを書店で確かめてください。過去問は、受ける年の版を選びます。どの本を選ぶかと使い方の助言は、このアプリの意見です。</p></div>`;
}
function refBooks() {
  const i = kt.legIndex(), leg = legNow(), L = kt.booksOf(bs).filter(b => b.st < 3), c = COVER[bs], P = L.filter(b => kt.isNow(b, i)).sort((a, b) => (b.core || 0) - (a.core || 0) || !!a.or - !!b.or), act = S().books.filter(b => b.s === bs && b.done < b.total), a = APP[bs], subs = S().set.subs[bs] || [], rest = L.filter(b => !(leg && P.includes(b)));
  return `${chipS('bks', bs)}
  <section class="cv s-${bs}"><div><h3>${a.name}で足りる所</h3><p>${c.app}</p></div><div><h3>本が要る所</h3><p>${c.book}</p></div></section>
  ${act.length >= 3 ? `<section class="note"><p>${a.subj}の進行中の教材が${act.length}冊あります。新しい本を足す前に、1冊終わらせるのがおすすめです。</p></section>` : ''}
  ${leg ? `<section><h2>いまの時期の本</h2>${P.length ? `${P.length > 3 ? '<p class="lead">全部は要りません。「まずこれ」から1〜2冊を選んでください。</p>' : ''}${list(P, () => 1)}` : `<p class="empty">「${esc(leg.name)}」の時期は、${a.subj}の本を足さなくて大丈夫です。${a.name}と学校の教科書で進めましょう。</p>`}</section>` : '<p class="lead">本番の日を<a href="#setup">設定</a>すると、いまの時期に合う本が先に出ます。</p>'}
  <section>${leg && rest.length ? '<h2>ほかの本</h2>' : ''}${[0, 1, 2].map(k => fold(STAGE[k], rest.filter(b => b.st === k), !leg)).join('')}</section>
  ${LINES[bs] && ['hist', 'sci'].includes(bs) && !subs.length ? '<p class="lead"><a href="#setup">設定</a>で受ける科目を選ぶと、その科目の本だけになります。</p>' : ''}`;
}
const uniRow = u => `<li><div><b>${esc(u.name)}</b><span>${esc(u.how)}　<bdi class="nw">${esc(u.ed)}</bdi></span></div><button class="btn sm" data-pxu="${esc(u.name)}">結果を入れる</button><a class="ib" href="${esc(u.url)}" target="_blank" rel="noopener" aria-label="${esc(u.name)}の赤本の情報">${icon('out')}</a></li>`;
function pastBooks() {
  const L = kt.booksOf(bs).filter(b => b.st === 3), W = kt.wantUnis(), ct = L.filter(b => b.k === 'ct'), ym = L.filter(b => b.k === 'ym'), un = L.filter(b => b.k === 'un'), mine = un.filter(b => kt.wants(b.uni)), other = un.filter(b => !mine.includes(b)), U = UNIS.filter(u => u.g === (ug || 'kyu'));
  return `${W.length ? `<section><h2>志望校の赤本</h2><ul class="nl un">${W.map(uniRow).join('')}</ul></section>` : '<p class="lead"><a href="#goal">志望校</a>を入れると、その大学の過去問が先に出ます。</p>'}
  <section><h2>教科ごとの過去問</h2>${chipS('bks', bs)}${mine.length ? `<h3 class="pu">志望校の${APP[bs].subj}</h3>${list(mine)}` : ''}${fold('共通テストの過去問', ct, 1)}${fold('共通テストの予想問題', ym)}${fold(mine.length ? 'ほかの大学の科目別' : '大学の科目別', other)}</section>
  <section><h2>全教科がそろう予想問題</h2><ul class="nl un">${PACKS.map(p => `<li><div><b>${esc(p[0])}</b><span>${esc(p[2])}　${esc(p[1])}　${esc(p[3])}</span></div><a class="ib" href="${esc(p[4])}" target="_blank" rel="noopener" aria-label="${esc(p[0])}の情報">${icon('out')}</a></li>`).join('')}</ul></section>
  <section><h2>大学ごとの赤本</h2><p class="lead">教学社の「大学赤本シリーズ」から、文系で受ける人に関わるものを載せています。ここにない大学も、赤本のサイトでさがせます。</p><div class="chips">${Object.entries(GROUP).map(([k, n]) => `<button class="chip" data-ug="${k}" aria-pressed="${k === (ug || 'kyu')}">${n}</button>`).join('')}</div><ul class="nl un">${U.map(uniRow).join('')}</ul></section>
  <section class="why"><h3>使う順番</h3><p>まず、志望校の最新の1年分を早めに見て、形と長さを知ります。そのあとは古い年から解き、直近の2年分は直前の力試しに残します。予想問題は、過去問を解き終えてから足せば十分です。解いた結果は<a href="#past">過去問の表</a>に残せます。</p></section>`;
}

/* ---------- まちがいノート ---------- */
let nf = '';
const WHY = ['知識が抜けていた', '解き方が浮かばなかった', '計算・書き写しのミス', '読みちがい', '時間が足りなかった'];
const place = x => [x.book, x.q].filter(Boolean).map(esc).join('　');
export function notes(main) {
  const all = S().notes, d = st.today(), D = kt.dueNotes(), L = all.filter(x => !nf || x.s === nf), W = L.filter(x => x.due && x.due > d).sort((a, b) => a.due < b.due ? -1 : 1), G = L.filter(x => !x.due);
  const line = x => unitLine('note', x.id, 0, x, `${x.q} ${x.memo || ''}`), act = x => `<button class="ib" data-nted="${x.id}" aria-label="直す">${icon('pen')}</button>`, row = (x, t, l) => `<li class="s-${x.s}"><div><b>${place(x)}</b><span>${t}${x.why ? `　${esc(x.why)}` : ''}</span>${l ? line(x) : ''}</div>${act(x)}</li>`;
  main.innerHTML = head('まちがいノート', '紙の問題集でまちがえた所を、忘れたころに出します', true) + `<div class="wrap"><section><div class="sh"><h2>きょう見直す</h2><button class="btn pri sm" data-ntadd>${icon('plus')}問題を足す</button></div>${D.length ? `<ul class="nt">${D.map(x => `<li class="s-${x.s}"><div class="nh"><div><b>${place(x)}</b><span>${APP[x.s].subj}　${x.lv + 1}回目${x.why ? `　${esc(x.why)}` : ''}</span>${x.memo ? `<p>${esc(x.memo)}</p>` : ''}${line(x)}</div>${act(x)}</div><div class="row"><button class="btn sm" data-ntno="${x.id}">まだ解けない</button><button class="btn sm pri" data-ntok="${x.id}">自力で解けた</button></div></li>`).join('')}</ul>` : `<p class="empty">${all.length ? 'きょうの分はありません。' : '問題集や過去問でまちがえたら、本の名前と番号だけ入れておきましょう。写さなくて大丈夫です。'}</p>`}<p class="lead">解けるたびに、${kt.GAP.join('・')}日後と間があきます。まだ解けない問題は、次の日にもどります。</p></section>
  ${all.length ? `<section><h2>これから</h2>${chipS('ntf', nf, 1)}${W.length ? `<ul class="nl">${W.slice(0, 80).map(x => row(x, `${md(x.due)}`, 1)).join('')}</ul>` : '<p class="empty">ありません。</p>'}</section>` : ''}${G.length ? `<section><h2>卒業した問題　${G.length}問</h2><ul class="nl">${G.slice(-30).reverse().map(x => row(x, APP[x.s].subj)).join('')}</ul></section>` : ''}</div>`;
}
let lastNote = {};
async function editNote(id) {
  const x = id ? st.find('notes', id) : { s: lastNote.s || on()[0]?.id, book: lastNote.book || '', q: '', why: '', memo: '' }, B = [...new Set([...S().books.map(b => b.name), ...S().notes.map(n => n.book)])].filter(Boolean);
  const v = await form(id ? '問題を直す' : 'まちがえた問題', `<label class="fd">教科<select name="s">${subjOpts(x.s, true)}</select></label><label class="fd">本の名前<input name="book" maxlength="40" list="ntb" value="${esc(x.book)}" placeholder="基礎問題精講"></label><datalist id="ntb">${B.map(n => `<option value="${esc(n)}">`).join('')}</datalist><label class="fd">ページや番号<input name="q" required maxlength="40" value="${esc(x.q)}" placeholder="p.84 45番"></label><label class="fd">原因<select name="why"><option value="">えらばない</option>${WHY.map(w => `<option${w === x.why ? ' selected' : ''}>${w}</option>`).join('')}</select></label><label class="fd">次に気をつけること<textarea name="memo" rows="2" maxlength="200">${esc(x.memo || '')}</textarea></label>${id ? '<label class="ck"><input type="checkbox" name="del">この問題を消す</label>' : ''}`);
  if (!v) return; if (v.del) { st.drop('notes', id); toast('消しました'); return; } const y = { s: v.s, book: v.book.trim(), q: v.q.trim() || '番号なし', why: v.why, memo: v.memo.trim() }; lastNote = y; if (id) st.put('notes', { ...x, ...y, u: y.s === x.s ? x.u || '' : '' }); else { kt.addNote(y); toast('あした、もう一度出します'); }
}

/* ---------- 過去問 ---------- */
export function past(main) {
  const T = kt.pastTable(), L = [...S().past].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.t - a.t);
  main.innerHTML = head('過去問', '解いた年度と得点率を、表でひと目に', true) + `<div class="wrap"><a class="nb" href="#books" data-tab="books|k">${icon('book')}<span>過去問集をさがす</span></a><section><div class="sh"><h2>記録</h2><button class="btn pri sm" data-pxadd>${icon('plus')}結果を入れる</button></div>${T.length ? T.map(g => `<h3 class="pu">${esc(g.uni)}</h3><div class="scroll"><table class="tb"><thead><tr><th>年度</th>${g.subs.map(s => `<th>${APP[s].subj}</th>`).join('')}</tr></thead><tbody>${g.years.map(([y, r]) => `<tr><th>${esc(y)}</th>${g.subs.map(s => { const c = r[s]; return `<td>${c ? `<b>${Math.round(c.pct)}%</b>${c.n > 1 ? `<small> ${c.n}回目</small>` : ''}` : '<small>まだ</small>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`).join('') : '<p class="empty">過去問を解いたら、大学・年度・得点を入れてください。どの年のどの教科がまだかが、表で分かります。</p>'}</section>
  ${L.length ? `<section><h2>解いた順</h2><ul class="nl">${L.slice(0, 40).map(x => `<li class="s-${x.s}"><div><b>${esc(x.uni)} ${esc(x.year)}年度　${APP[x.s].subj}</b><span>${md(x.date)}　${x.score}/${x.max}点${x.min ? `　${x.min}分` : ''}${x.memo ? `　${esc(x.memo)}` : ''}</span></div><button class="ib" data-pxed="${x.id}" aria-label="直す">${icon('pen')}</button></li>`).join('')}</ul></section>` : ''}
  <section class="why"><h3>使う順番</h3><p>最新の2年分は、直前の力試しに残しておきます。古い年から始めて、落とした問題は<a href="#note">まちがいノート</a>へ。2回目は、2週間以上あけると覚えた答えに引っぱられにくくなります。</p></section></div>`;
}
async function editPast(id, uni) {
  const l = S().past.at(-1), x = id ? st.find('past', id) : { uni: uni || l?.uni || S().goals[0]?.name || '', year: '', s: l?.s, score: '', max: l?.max || 100, min: '', date: st.today(), memo: '' }, U = [...new Set(['共通テスト', ...S().goals.map(g => g.name), ...S().past.map(p => p.uni)])];
  const v = await form(id ? '過去問を直す' : '過去問の結果', `<label class="fd">大学・試験<input name="uni" required maxlength="40" list="pxu" value="${esc(x.uni)}"></label><datalist id="pxu">${U.map(n => `<option value="${esc(n)}">`).join('')}</datalist><div class="two"><label class="fd">年度<input name="year" type="number" required min="1980" max="2100" value="${esc(x.year)}" placeholder="2024"></label><label class="fd">教科<select name="s">${subjOpts(x.s, true)}</select></label><label class="fd">得点<input name="score" type="number" required min="0" max="9999" step="any" value="${esc(x.score)}"></label><label class="fd">満点<input name="max" type="number" required min="1" max="9999" step="any" value="${esc(x.max)}"></label><label class="fd">解いた日<input name="date" type="date" required value="${x.date}"></label><label class="fd">かかった分<input name="min" type="number" min="0" max="600" value="${esc(x.min)}"></label></div><label class="fd">ひとこと<input name="memo" maxlength="60" value="${esc(x.memo || '')}"></label>${id ? '<label class="ck"><input type="checkbox" name="del">この記録を消す</label>' : ''}`);
  if (!v) return; if (v.del) { st.drop('past', id); toast('消しました'); return; } if (!(+v.max > 0) || +v.score > +v.max) { toast('得点が満点をこえているので、保存しませんでした'); return; } st.put('past', { ...x, uni: v.uni.trim() || '過去問', year: v.year, s: v.s, score: +v.score, max: +v.max, min: +v.min || '', date: st.isDate(v.date) ? v.date : st.today(), memo: v.memo.trim() }); toast('保存しました');
}

/* ---------- 出願と当日 ---------- */
const yen = n => (+n || 0).toLocaleString() + '円', STEP = [['sent', '出願した'], ['paid', '検定料を払った'], ['card', '受験票を用意した']];
export function apply(main) {
  const t = tabOf('apply', 'd'); main.innerHTML = head('出願と当日', '締切と費用を、1か所で', true) + `<div class="wrap">${tabs('apply', [['d', '日程'], ['b', '持ち物'], ['t', '時間割']], t)}${{ d: applyTab, b: bagTab, t: timeTab }[t]()}</div>`;
}
function applyTab() {
  const L = [...S().apply].sort((a, b) => (a.exam || a.close || '9') < (b.exam || b.close || '9') ? -1 : 1), W = kt.warnings(), c = kt.cost(), D = st.today();
  return `${W.length ? `<section class="note col">${W.map(([, m]) => `<p>${esc(m)}</p>`).join('')}</section>` : ''}<section><div class="sh"><h2>受ける試験</h2><button class="btn pri sm" data-apadd>${icon('plus')}試験を足す</button></div>${L.length ? `<ul class="ap">${L.map(x => `<li><div class="bh"><h3>${esc(x.name)}</h3><button class="ib" data-aped="${x.id}" aria-label="${esc(x.name)}を直す">${icon('pen')}</button></div><p class="ed">${kt.KIND[x.kind]}${x.fee ? `　検定料 ${yen(x.fee)}` : ''}</p><dl>${[['close', '出願の締切'], ['exam', '試験'], ['result', '発表'], ['pay', '入学手続き']].filter(([k]) => x[k]).map(([k, n]) => `<div${x[k] < D ? ' class="past"' : ''}><dt>${n}</dt><dd>${far(x[k], D)}</dd></div>`).join('')}</dl><div class="chips">${STEP.map(([k, n]) => `<button class="chip" data-apst="${x.id}|${k}" aria-pressed="${!!x[k]}">${n}</button>`).join('')}</div></li>`).join('')}</ul>` : '<p class="empty">受ける大学が見えてきたら、出願の締切・試験日・発表日を入れておきましょう。重なりと、入学金の締切の前後を調べます。</p>'}</section>
  ${L.length ? `<section class="tiles st4"><div class="tile"><span>検定料の合計</span><b>${yen(c.fee)}</b></div><div class="tile"><span>入学金の合計(全部払う場合)</span><b>${yen(c.ent)}</b></div></section>` : ''}<section class="row"><button class="btn" data-ics>${icon('cal')}カレンダーに書き出す</button></section>
  <section class="why"><h3>2027年度の例</h3><p>共通テストの出願は2026年9月15日から10月2日まで(Webのみ、検定料は3教科以上18,000円)。国公立大の出願は1月25日から2月3日、前期の試験は2月25日から、後期は3月12日以降でした。受ける年の日程は、<a href="https://www.dnc.ac.jp/kyotsu/" target="_blank" rel="noopener">大学入試センター</a>と各大学の募集要項で必ず確かめてください。</p></section>`;
}
function bagTab() { const b = S().bag, n = kt.BAG.filter(([k]) => b[k]).length; return `<section><div class="sh"><h2>当日の持ち物</h2><p>${n}/${kt.BAG.length}</p></div><ul class="td">${kt.BAG.map(([k, t]) => `<li class="${b[k] ? 'ok' : ''}"><button data-bag="${k}" aria-pressed="${!!b[k]}" aria-label="${t}">${icon('check')}</button><div><b>${t}</b></div></li>`).join('')}</ul>${n ? '<button class="btn sm" data-bagx>印を全部はずす</button>' : ''}<p class="lead">スマホやスマートウォッチは、電源を切ってかばんの中へ。机に置けるものは試験ごとに決まっているので、受験案内や受験票の注意で確かめてください。</p></section>`; }
function timeTab() { return kt.TIME.map(([n, L]) => `<section><h2>${n}</h2><ul class="tt">${L.map(([s, a, z, k]) => `<li class="s-${k}${S().set.on.includes(k) ? '' : ' past'}"><time>${a}〜${z}</time><b>${s}</b></li>`).join('')}</ul></section>`).join('') + '<p class="lead">2027年度の共通テストの時間割です。模試を休日にこの時刻どおりに解くと、当日の体の流れがつかめます。受ける年の時間割は、受験案内で確かめてください。</p>'; }
async function editApply(id) {
  let x = id ? st.find('apply', id) : null; if (!x) { const k = await form('試験を足す', `<label class="fd">種類<select name="kind">${opts(kt.KIND, S().apply.some(a => a.kind === 'ct') ? 'ko' : 'ct')}</select></label>`, '次へ'); if (!k) return; x = { kind: k.kind, name: k.kind === 'ct' ? '共通テスト' : '', ...kt.seedOf(k.kind) }; }
  const f = (n, l, ty = 'date', e = '') => `<label class="fd">${l}<input name="${n}" type="${ty}" value="${esc(x[n] || '')}" ${e}></label>`, m = 'min="0" max="9999999" step="100"';
  const v = await form(kt.KIND[x.kind], `<label class="fd">大学・学部・方式<input name="name" required maxlength="40" value="${esc(x.name)}" list="apg"></label><datalist id="apg">${S().goals.map(g => `<option value="${esc(g.name)}">`).join('')}</datalist><div class="two">${f('open', '出願の始まり')}${f('close', '出願の締切')}${x.kind === 'kr' ? '' : f('exam', '試験日')}${x.kind === 'ct' ? '' : f('result', '発表') + f('pay', '入学手続きの締切')}${f('fee', '検定料(円)', 'number', m)}${x.kind === 'ct' ? '' : f('ent', '入学金(円)', 'number', m)}</div>${id ? '<label class="ck"><input type="checkbox" name="del">この試験を消す</label>' : ''}`);
  if (!v) return; if (v.del) { st.drop('apply', id); toast('消しました'); return; } const o = { ...x, name: v.name.trim() || kt.KIND[x.kind] }; for (const k of ['open', 'close', 'exam', 'result', 'pay']) o[k] = st.isDate(v[k]) ? v[k] : ''; o.fee = +v.fee || 0; o.ent = +v.ent || 0; st.put('apply', o); toast('保存しました');
}

/* ---------- 集中タイマー ---------- */
let fs = ''; const PRE = [['25分+休けい5分', 25, 5], ['50分+休けい10分', 50, 10], ['15分だけ', 15, 0]], EXAM = { math: [['数学I・A', 70], ['数学II・B・C', 70]], eng: [['リーディング', 80], ['リスニング', 30]], jpn: [['国語', 90]], hist: [['1科目', 60]], sci: [['基礎2科目', 60]], info: [['情報Ⅰ', 60]] };
export function focus(main) {
  const t = S().timer; if (!on().some(a => a.id === fs)) fs = on()[0]?.id || 'math';
  main.innerHTML = head('集中タイマー', '紙の勉強を、時間を区切って', true) + `<div class="wrap">${t ? `<section class="fcs${t.rest ? ' rest' : ''} s-${t.s}"><p>${t.rest ? '休けい' : `${APP[t.s]?.subj || ''}${t.goal ? `　${t.goal}分` : ''}`}</p><b id="fcl">0:00</b><div class="mt"><i id="fcb"></i></div><button class="btn" data-act="tstop">${t.rest ? '休けいを終わる' : 'ここで止めて記録する'}</button></section>` : `<section><h2>教科</h2>${chipS('fcs', fs)}</section><section><h2>区切って進める</h2><div class="tiles">${PRE.map(([n, g, b]) => `<button class="tile" data-fcgo="${g}|${b}"><b>${n}</b></button>`).join('')}</div></section><section><h2>共通テストの時間で解く</h2><div class="tiles">${EXAM[fs].map(([n, g]) => `<button class="tile" data-fcgo="${g}|0"><b>${n}</b><span>${g}分</span></button>`).join('')}</div></section>`}<p class="lead">終わると音で知らせ、紙の勉強の時間に入ります。計っている間は、画面が消えないようにします。ほかのアプリに切りかえている間は、音が鳴らないことがあります。教材アプリの中の時間は自動で入るので、こちらでは計らなくて大丈夫です。</p></div>`;
}
let ac = null, lock = null;
const beep = () => { try { if (!ac) return; [0, .25, .5].forEach(d => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.frequency.value = 880; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .22); }); } catch { /* 音が使えない端末では、表示だけ */ } };
const wake = async () => { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); if (!S().timer) unlock(); } catch { lock = null; } };
export const unlock = () => { lock?.release?.().catch(() => {}); lock = null; };
/** 1秒ごとに呼ばれる。時間が来て切りかわったら true */
export function tickFocus() {
  const t = S().timer; if (!t) return false; const sec = (Date.now() - t.t0) / 1000, el = $('#fcl'); if (el) { el.textContent = clock(t.goal ? Math.max(0, Math.ceil(t.goal * 60 - sec)) : sec); const b = $('#fcb'); if (b && t.goal) b.style.width = Math.min(100, sec / t.goal / .6) + '%'; }
  if (t.goal && !document.hidden && (!lock || lock.released) && 'wakeLock' in navigator && !tickFocus.busy) { tickFocus.busy = 1; wake().finally(() => setTimeout(() => { tickFocus.busy = 0; }, 5000)); }
  if (!t.goal || sec < t.goal * 60) return false; beep(); const over = sec - t.goal * 60;
  if (t.rest) { st.stopTimer(); toast('休けいが終わりました'); } else { st.stopTimer(); toast(`${t.goal}分、おつかれさまでした`); if (t.brk && over < t.brk * 60) st.startTimer('', { goal: t.brk, rest: 1 }); } if (!S().timer) unlock(); return true;
}

/* ---------- 押されたとき ---------- */
export async function click(d) {
  if (d.bks !== undefined) { bs = d.bks; return true; } if (d.ntf !== undefined) { nf = d.ntf; return true; } if (d.fcs !== undefined) { fs = d.fcs; return true; }
  if (d.bkadd) {
    const b = BOOKS.find(x => x.id === d.bkadd), v = await form('教材に足す', `<p>${esc(b.name)}</p><div class="two"><label class="fd">全体の量(${esc(b.unit)})<input name="total" type="number" required min="1" max="99999" value="${b.n || ''}"></label><label class="fd">終わらせたい日<input name="by" type="date" value="${kt.byDate()}"></label></div>`, '足す'); if (!v) return true;
    st.put('books', { bk: b.id, name: b.name.slice(0, 40), s: b.s, unit: b.unit, total: Math.max(1, Math.round(+v.total) || 1), done: 0, from: 0, by: st.isDate(v.by) ? v.by : '', log: {} }); toast('足しました。きょうの量はホームに出ます'); return true;
  }
  if (d.ntadd !== undefined) { await editNote(); return true; } if (d.nted) { await editNote(d.nted); return true; }
  if (d.ntok || d.ntno) { const x = kt.review(d.ntok || d.ntno, !!d.ntok); if (x) toast(x.due ? `次は${md(x.due)}です` : '卒業しました'); return true; }
  if (d.ug) { ug = d.ug; return true; } if (d.pxu) { await editPast('', d.pxu); return true; }
  if (d.pxadd !== undefined) { await editPast(); return true; } if (d.pxed) { await editPast(d.pxed); return true; }
  if (d.apadd !== undefined) { await editApply(); return true; } if (d.aped) { await editApply(d.aped); return true; }
  if (d.apst) { const [id, k] = d.apst.split('|'), x = st.find('apply', id); if (x) st.put('apply', { ...x, [k]: !x[k] }); return true; }
  if (d.bag) { const b = S().bag; if (b[d.bag]) delete b[d.bag]; else b[d.bag] = 1; st.save(); return true; } if (d.bagx !== undefined) { S().bag = {}; st.save(); return true; }
  if (d.ics !== undefined) { saveFile(`astrolabe-${st.today()}.ics`, kt.ics(), 'text/calendar'); toast('カレンダーアプリで開いてください'); return 'keep'; }
  if (d.fcgo) { const [g, b] = d.fcgo.split('|').map(Number); if (S().timer) st.stopTimer(); try { ac ||= new AudioContext(); ac.resume(); } catch { ac = null; } st.startTimer(fs, { goal: g, brk: b }); return true; }
  return false;
}
