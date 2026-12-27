// 計画: 今週・航路・教材・予定・設定
import { $, esc, icon, head, tabs, tabOf, hm, md, ymd, far, form, ask, toast } from './dom.js';
import * as st from '../core/store.js';
import { APPS, APP, LINES, planOf, secOf } from '../core/apps.js';
import { cardHTML } from './claude.js';
import { week, weights, legs, legNow, events, bookToday, ctOf } from '../core/plan.js';
import * as share from '../core/share.js';
import * as au from '../core/auto.js';
import { noteHTML } from './whole.js';
const S = st.state, W = ['日', '月', '火', '水', '木', '金', '土'];
export const subjOpts = (cur, all) => (all ? APPS : APPS.filter(a => S().set.on.includes(a.id) || a.id === cur)).map(a => `<option value="${a.id}"${a.id === cur ? ' selected' : ''}>${a.subj}</option>`).join('');
export const evRow = (e, act = true) => { const n = st.between(st.today(), e.date), k = { exam: '本番', mock: '模試', test: '定期テスト', other: '予定', apply: '出願・手続き' }[e.kind] || '予定'; return `<li class="ev k-${e.kind}"><time>${far(e.date, st.today())}</time><div><b>${esc(e.name)}</b><span>${k}${n > 0 ? `　あと${n}日` : n === 0 ? '　きょう' : ''}</span></div>${act && !e.auto ? `<button class="ib" data-evdel="${e.id}" aria-label="${esc(e.name)}を消す">${icon('trash')}</button>` : ''}</li>`; };
export function page(main) {
  const t = tabOf('plan', 'w'), s = S(), leg = legNow();
  main.innerHTML = head('計画', s.set.exam ? `本番 ${ymd(s.set.exam)}　あと${Math.max(0, st.between(st.today(), s.set.exam))}日` : '本番の日から、いまやることを決めます') + `<div class="wrap">${tabs('plan', [['w', '今週'], ['l', '航路'], ['b', '教材'], ['e', '予定']], t)}${!s.set.exam ? '<section class="call"><h2>航路を引く</h2><p>本番の日と、1日に使える時間を決めると、3年先でも今週の割りふりまで出ます。</p><a class="btn pri" href="#all">志望校と日程を設定する</a></section>' : ''}${{ w: weekTab, l: legTab, b: bookTab, e: evTab }[t](leg)}</div>`;
}
let wk = 0;
function weekTab(leg) {
  const m = st.addDays(st.monday(st.today()), wk * 7), D = week(m), d0 = st.today(), w = weights(wk ? m : d0), tot = {}, act = {}; D.forEach(x => { x.items.forEach(i => { tot[i.id] = (tot[i.id] || 0) + i.min; }); APPS.forEach(a => { act[a.id] = (act[a.id] || 0) + secOf(a.id, x.d) / 60; }); });
  const max = Math.max(60, ...APPS.map(a => Math.max(tot[a.id] || 0, act[a.id] || 0))), ev = events().filter(e => e.date >= m && e.date <= st.addDays(m, 6));
  return `${noteHTML()}${cardHTML()}<a class="nb" href="#whole">${icon('cal')}<span>${S().master ? '全体計画をひらく' : '本番までの全体計画を作る'}</span></a><section><div class="wh"><button class="ib" data-wk="-1" aria-label="前の週">${icon('back')}</button><h2>${wk === 0 ? '今週' : wk === 1 ? '来週' : wk === -1 ? '先週' : md(m).replace(/\(.+/, '') + 'からの週'}</h2><button class="ib" data-wk="1" aria-label="次の週">${icon('right')}</button></div>
    <ol class="wkl">${D.map(x => `<li class="${x.d === d0 ? 'now' : x.d < d0 ? 'past' : ''}"><div class="wd"><b>${W[st.at(x.d).getDay()]}</b><span>${st.at(x.d).getDate()}</span></div><div class="wb">${ev.filter(e => e.date === x.d).map(e => `<em>${esc(e.name)}</em>`).join('')}${S().off[x.d] ? '<i class="off">おやすみ</i>' : x.items.map(i => `<a href="#a-${i.id}" class="s-${i.id}" style="flex-grow:${i.min}"><b>${APP[i.id].subj}</b><span>${i.min}分</span></a>`).join('') || '<i class="off">予定なし</i>'}</div>${x.ai ? '<i class="aid">Claude</i>' : ''}${x.d >= d0 ? `<button class="chip g" data-off="${x.d}">${S().off[x.d] ? 'もどす' : '休む'}</button>` : ''}</li>`).join('')}</ol><p class="lead">「休む」にした日の分は、ほかの日にたまりません。配分だけを組み直します。</p></section>
  <section><h2>配分と実際</h2><div class="kv">${APPS.filter(a => S().set.on.includes(a.id)).map(a => { const p = tot[a.id] || 0, r = Math.round(act[a.id] || 0); return `<div class="s-${a.id}"><b>${a.subj}</b><div class="gb"><i style="width:${Math.min(100, r / max * 100)}%"></i>${p ? `<u style="left:${Math.min(100, p / max * 100)}%"></u>` : ''}</div><span>${hm(r * 60)}<small> / ${p ? hm(p * 60) : 'なし'}</small></span></div>`; }).join('')}</div><p class="lead">棒が実際の時間、縦線が計画です。${S().set.w ? '配分は自分で決めたものです。' : au.active() ? '時間と配分は、「学力からプラン」が志望校との差に合わせて決めています。' : `配分はおまかせです。${leg ? `いまの区間「${esc(leg.name)}」に合わせ、` : ''}模試でへこんだ教科を少し増やします。`}</p><div class="row">${au.active() ? '<a class="btn pri" href="#menu">時間割と4週間のメニュー</a>' : ''}<a class="btn" href="#auto">学力からプラン</a><a class="btn" href="#setup">時間と配分を変える</a></div></section>`;
}
function legTab(leg) {
  const L = legs(), d = st.today(), P = APPS.map(a => [a, planOf(a.id)]), ex = S().set.exam; if (!L.length) return '';
  return `<section class="call"><h2>全体計画</h2><p>${S().master ? '本番までの月ごとの計画です。模試や過去問の結果から、直す案が出ます。' : '本番までにやる単元・模試・過去問を、月ごとに並べます。作ったあとは、結果に合わせて直していけます。'}</p><a class="btn pri" href="#whole">${S().master ? '全体計画をひらく' : '全体計画を作る'}</a></section><section><h2>本番までの航路</h2><ol class="legs">${L.map(x => `<li class="${x === leg || x.name === leg?.name ? 'now' : x.to < d ? 'past' : ''}"><h3>${esc(x.name)}</h3><p class="dt">${x.from ? md(x.from).replace(/\(.+/, '') + ' ' : ''}〜 ${ymd(x.to)}${au.active() && x.to >= d && au.aim(x.to) ? `　終わりの目標 <b>偏差値${au.aim(x.to)}</b>` : ''}</p><p>${x.aim}</p>${x.name === leg?.name ? `<dl>${APPS.filter(a => S().set.on.includes(a.id) && x.tip[a.id]).map(a => `<div class="s-${a.id}"><dt>${a.subj}</dt><dd>${x.tip[a.id]}</dd></div>`).join('')}</dl>` : ''}</li>`).join('')}</ol><p class="lead">${['kou', 'sotsu'].includes(S().set.me?.kind) ? '本番の日から逆算した目安です。' : '現役で受ける場合の、学年に合わせた目安です。'}</p></section>
  <section><h2>各アプリの計画</h2><ul class="rows">${P.map(([a, p]) => { const w = share.status(a.id), d = share.dateFor(a.id) || (['sci', 'info'].includes(a.id) && ctOf()) || ex; return `<li class="s-${a.id}"><a href="#a-${a.id}-plan"><b>${a.full}</b><span>${p ? `試験日 ${ymd(p.date)}${w[0] === 'wait' ? '　次に開いたときに変わります' : ex && p.date !== d ? '　<em class="warn">Astrolabeの設定とちがいます</em>' : ''}` : w[0] === 'wait' ? '開くと計画ができます' : 'まだ計画がありません'}</span></a></li>`; }).join('')}</ul><div class="row"><a class="btn" href="#all">志望校と日程を一括で設定</a></div><p class="lead">理科基礎と情報Ⅰは、共通テストの日に合わせます。</p></section>`;
}
export const bookRow = b => { const q = bookToday(b), p = b.total ? b.done / b.total * 100 : 0; return `<li class="s-${b.s}"><div class="bh"><b>${esc(b.name)}</b><button class="ib" data-bked="${b.id}" aria-label="${esc(b.name)}を直す">${icon('pen')}</button></div><div class="mt"><i style="width:${p}%"></i></div><p>${b.done} / ${b.total}${esc(b.unit)}${b.done >= b.total ? '　終わりました' : `　きょうは${q.to}${esc(b.unit)}まで${q.late ? '　<em class="warn">目標の日を過ぎています</em>' : b.by ? `　${md(b.by)}に終わるペース` : ''}`}</p>${b.done < b.total ? `<div class="row"><button class="btn sm" data-bkto="${b.id}|${q.to}"${q.ok ? ' disabled' : ''}>${q.ok ? 'きょうの分は終わり' : `${q.to}${esc(b.unit)}まで進めた`}</button><button class="btn sm gh2" data-bkask="${b.id}">進んだ所を入れる</button></div>` : ''}</li>`; };
function bookTab() { const L = S().books; return `<section><h2>手持ちの教材</h2>${L.length ? `<ul class="books">${L.map(bookRow).join('')}</ul>` : '<p class="empty">単語帳や問題集など、紙の教材を入れると、終わらせたい日から1日の量を出します。</p>'}<button class="btn" data-bked="">教材を足す</button><p class="lead">何を買うか迷ったら、<a href="#books">参考書ガイド</a>へ。アプリで足りる所と、本が要る所を分けて出します。</p></section>`; }
function evTab() { const L = events(), d = st.today(), F = L.filter(e => e.date >= d), O = L.filter(e => e.date < d).reverse(); return `<section><h2>これからの予定</h2>${F.length ? `<ul class="evs">${F.map(e => evRow(e)).join('')}</ul>` : '<p class="empty">模試の申し込みや定期テストの日を入れておくと、ホームに日数が出ます。</p>'}<div class="row"><button class="btn" data-evadd>予定を足す</button><button class="btn" data-ics>${icon('cal')}カレンダーに書き出す</button></div></section>${O.length ? `<section><h2>終わった予定</h2><ul class="evs">${O.slice(0, 20).map(e => evRow(e)).join('')}</ul></section>` : ''}`; }

export function setup(main) {
  const s = S().set, y = new Date().getFullYear(), now = weights(), auto = !s.w;
  main.innerHTML = head('航路の設定', 'いつでも変えられます', true) + `<div class="wrap set">
  <section><h2>志望校と日程</h2><p>志望校・本番の日・共通テストの日・科目は、一括設定で決めると、6つのアプリの計画にも入ります。</p><a class="btn pri" href="#all">一括設定をひらく</a></section>
  <section><h2>学力からプラン</h2><p>いまの偏差値と学校の形を入れると、志望校との差から、時間と配分を自動で決めます。</p><a class="btn" href="#auto">${au.active() ? 'プランを見る' : '自動でプランを組む'}</a></section>
  <section><h2>本番の日</h2><div class="chips">${[1, 2, 3, 4].map(i => `<button class="chip" data-sy="${y + i}" aria-pressed="${s.exam.startsWith(String(y + i))}">${y + i}年春</button>`).join('')}</div><label class="fd">日付<input type="date" data-s="exam" value="${s.exam}"></label><p class="lead">志望校の試験日です。年を押すと、国公立大の前期日程に多い2月25日が入ります。</p>
    <label class="ck"><input type="checkbox" data-s="ct"${s.ct ? ' checked' : ''}>共通テストを受ける${ctOf(s) ? `(${ymd(ctOf(s))}${s.ctd ? '' : 'ごろ'})` : ''}</label></section>
  <section><h2>1日に使える時間(分)</h2><div class="mins">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label><b>${W[i]}</b><input type="number" inputmode="numeric" min="0" max="900" step="10" data-min="${i}" value="${s.mins[i]}" aria-label="${W[i]}曜日の分"></label>`).join('')}</div><p class="lead">家や塾で自分の勉強に使える時間です。少なめに入れるほうが続きます。${au.active() ? (au.me().hand ? '自分で変えた時間を使っています。<a href="#auto">学力からプラン</a>で、自動にもどせます。' : 'いまは<a href="#auto">学力からプラン</a>が自動で決めています。ここで変えると、自分で決めた時間を優先します。') : ''}</p></section>
  <section><h2>教科と科目</h2><div class="chips">${APPS.map(a => `<button class="chip s-${a.id}" data-on="${a.id}" aria-pressed="${s.on.includes(a.id)}">${a.subj}</button>`).join('')}</div>
    ${[['hist', '地歴公民で受ける科目'], ['sci', '理科基礎で受ける科目']].filter(([k]) => s.on.includes(k)).map(([k, n]) => `<h3>${n}</h3><div class="chips">${Object.entries(LINES[k]).filter(([l]) => !(k === 'sci' && l === 'j')).map(([l, x]) => `<button class="chip s-${k}" data-sub="${k}|${l}" aria-pressed="${s.subs[k].includes(l)}">${x}</button>`).join('')}</div>`).join('')}<p class="lead">選ばないうちは、全部の科目を数えます。</p>
    <label class="ck"><input type="checkbox" data-s="jr"${s.jr ? ' checked' : ''}>中学の単元も進み具合に入れる</label></section>
  <section><h2>教科の配分</h2><div class="chips"><button class="chip" data-auto="1" aria-pressed="${auto}">おまかせ</button><button class="chip" data-auto="0" aria-pressed="${!auto}">自分で決める</button></div><div class="wts">${APPS.filter(a => s.on.includes(a.id)).map(a => `<label class="s-${a.id}"><b>${a.subj}</b><input type="range" min="0" max="6" step="1" data-w="${a.id}" value="${now[a.id]}"${auto ? ' disabled' : ''}><output>${now[a.id]}</output></label>`).join('')}</div><p class="lead">数字の比で時間を分けます。おまかせのときは、時期によって変わります。</p></section>
  <section><h2>表示</h2><label class="fd">明るさ<select data-s="theme"><option value="">端末に合わせる</option><option value="light"${s.theme === 'light' ? ' selected' : ''}>明るい</option><option value="dark"${s.theme === 'dark' ? ' selected' : ''}>暗い</option></select></label><label class="fd">アプリの開き方<select data-s="win"><option value="in">Astrolabeの中で開く</option><option value="out"${s.win === 'out' ? ' selected' : ''}>別の画面で開く</option></select></label></section>
  <div class="row"><a class="btn pri" href="#home">星盤へ</a><a class="btn" href="#plan">今週の計画を見る</a></div></div>`;
}
async function editBook(id) {
  const b = id ? st.find('books', id) : { name: '', s: 'eng', unit: 'ページ', total: '', done: 0, by: '' };
  const v = await form(id ? '教材を直す' : '教材を足す', `<label class="fd">名前<input name="name" required maxlength="40" value="${esc(b.name)}"></label><label class="fd">教科<select name="s">${subjOpts(b.s, true)}</select></label><div class="two"><label class="fd">全体の量<input name="total" type="number" min="1" max="99999" required value="${b.total}"></label><label class="fd">単位<select name="unit">${[...new Set(['ページ', '問', '語', '講', '章', b.unit])].map(u => `<option${u === b.unit ? ' selected' : ''}>${u}</option>`).join('')}</select></label></div><div class="two"><label class="fd">終わった所<input name="done" type="number" min="0" value="${b.done}"></label><label class="fd">終わらせたい日<input name="by" type="date" value="${b.by || ''}"></label></div>${id ? '<label class="ck"><input type="checkbox" name="del">この教材を消す</label>' : ''}`); if (!v) return;
  if (v.del) { st.drop('books', id); toast('消しました'); return; } const total = +v.total, done = Math.min(total, +v.done || 0); st.put('books', { ...b, name: v.name.trim() || '教材', s: v.s, unit: v.unit, total, done, by: v.by, auto: v.by && v.by === b.by ? b.auto || 0 : 0, sta: v.by === b.by ? b.sta || '' : '', ...(id && done === b.done ? {} : { from: done, log: {} }) }); toast('保存しました');
}
/** 押されたものがこの画面のものなら true。'keep' は描き直さない */
export async function click(d, t) {
  if (d.wk) { wk = Math.max(-8, Math.min(8, wk + +d.wk)); return true; }
  if (d.off) { const o = S().off; if (o[d.off]) delete o[d.off]; else o[d.off] = 1; st.save(); return true; }
  if (d.bked !== undefined) { await editBook(d.bked); return true; }
  if (d.bkto) { const [id, n] = d.bkto.split('|'); st.bookTo(id, +n); return true; }
  if (d.bkask) { const b = st.find('books', d.bkask), v = await form(b.name, `<label class="fd">どこまで進みましたか(${esc(b.unit)})<input name="n" type="number" min="0" max="${b.total}" value="${b.done}"></label>`); if (v) st.bookTo(b.id, +v.n || 0); return true; }
  if (d.evadd !== undefined) { const v = await form('予定を足す', '<label class="fd">名前<input name="name" required maxlength="40" placeholder="第1回 共通テスト模試"></label><label class="fd">日付<input name="date" type="date" required></label><label class="fd">種類<select name="kind"><option value="mock">模試</option><option value="test">定期テスト</option><option value="exam">入試</option><option value="other">そのほか</option></select></label>'); if (v && st.isDate(v.date)) st.put('ev', { name: v.name.trim() || '予定', date: v.date, kind: v.kind }); return true; }
  if (d.evdel) { if (await ask('この予定を消しますか?', '消す')) st.drop('ev', d.evdel); return true; }
  const s = S().set;
  if (d.sy) { st.setting('exam', d.sy + '-02-25'); if (!s.start) st.setting('start', st.today()); return true; }
  if (d.on) { const on = s.on.includes(d.on) ? s.on.filter(x => x !== d.on) : APPS.map(a => a.id).filter(x => x === d.on || s.on.includes(x)); if (!on.length) { toast('1教科は残してください'); return true; } st.setting('on', on); return true; }
  if (d.sub) { const [k, l] = d.sub.split('|'), L = s.subs[k]; st.setting('subs', { ...s.subs, [k]: L.includes(l) ? L.filter(x => x !== l) : [...L, l] }); return true; }
  if (d.auto) { st.setting('w', d.auto === '1' ? null : weights()); return true; }
  return false;
}
export function change(e) {
  const d = e.target.dataset, v = e.target.type === 'checkbox' ? e.target.checked : e.target.value, s = S().set;
  if (d.s) { if (d.s === 'exam') { if (v && (!st.isDate(v) || v <= st.today())) { toast('あしたより後の日を選んでください'); e.target.value = s.exam; return true; } if (!s.start && v) st.setting('start', st.today()); } st.setting(d.s, v); return true; }
  if (d.min) { const m = [...s.mins]; m[+d.min] = Math.max(0, Math.min(900, Math.round(+v || 0))); e.target.value = m[+d.min]; if (au.active()) au.setMe({ hand: 1 }); st.setting('mins', m); return 'keep'; }
  if (d.w) { st.setting('w', { ...s.w, [d.w]: +v }); return 'keep'; } return false;
}
export function input(e) { if (e.target.dataset.w) e.target.nextElementSibling.textContent = e.target.value; }
