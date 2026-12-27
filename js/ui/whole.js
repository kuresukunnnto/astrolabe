// 全体計画の画面: 月ごとの一覧、結果からの直す案、自分での足し引き
import { $, esc, icon, head, hm, md, ymd, form, ask, toast } from './dom.js';
import * as st from '../core/store.js';
import * as ms from '../core/master.js';
import { APPS, APP, UNIT } from '../core/apps.js';
import { active, aim } from '../core/auto.js';
import { costOf } from '../core/plan.js';
import { subjOpts } from './plan.js';
import { deepStart } from './deep.js';
const S = st.state, on = () => APPS.filter(a => S().set.on.includes(a.id)), open = new Set(); let first = true, pickd = false;
/** 作り方を選ぶ */
const pickHTML = () => `<section id="wpick"><h2>どちらで作りますか</h2><div class="wk2"><button data-wmk="quick"><b>暫定</b><span>いまの設定だけで、すぐに作ります。あとから「より詳細」に作り直せます。</span></button><button data-wmk="deep"><b>より詳細</b><span>いまの学力、使える時間、教科ごとの進み具合、持っている参考書や単語帳を順に聞いて、週ごとの中身まで作ります。</span></button></div></section>`;
const mo = (m, y = true) => { const [a, b] = m.split('-').map(Number); return `${y ? a + '年' : ''}${b}月`; }, idOf = p => p.keys.join('~') || 'cfg';
/** ホームと計画に出す知らせ。直す所がある案だけ数える */
export function noteHTML() { const n = S().master ? ms.pending().filter(p => !p.ok).length : 0; return n ? `<section class="note"><p>結果をもとに、<b>全体計画を直す案が${n}件</b>あります。</p><a class="btn sm" href="#whole">見てみる</a></section>` : ''; }
const minsOf = x => x.k === 'unit' ? costOf(UNIT[x.s + ':' + x.u]) : x.k === 'redo' ? costOf(UNIT[x.s + ':' + x.u]) / 2 : +x.min || (ms.KIND[x.k][1] || 0) * (x.n || 1);
function row(x) {
  const ok = ms.doneOf(x), n = ['ctm', 'nim', 'ctp', 'past', 'real'].includes(x.k) ? `${Math.min(ms.countOf(x), x.n)} / ${x.n}回` : '', tag = x.k === 'book' || x.k === 'hsx' ? `約${hm(Math.max(10, Math.round(x.min / 10) * 10) * 60)}` : x.k === 'redo' ? 'もう一度' : x.k === 'boost' || x.k === 'again' ? hm(minsOf(x) * 60) : x.k === 'own' ? (x.min ? hm(x.min * 60) : '自分で追加') : x.k === 'unit' && !ok && ms.started(x) ? 'とちゅう' : n, go = x.u ? `u-${x.u}` : '', name = esc(ms.nameOf(x));
  return `<li${ok ? ' class="ok"' : ''}>${go ? `<a href="#a-${x.s}-${go}">${name}</a>` : `<span>${name}</span>`}${ok ? `<em>${icon('check')}済み</em>` : tag ? `<em>${tag}</em>` : ''}<button class="ib" ${x.k === 'book' ? `data-bked="${x.b}"` : `data-wed="${x.id}"`} aria-label="${name}を動かす・消す">${icon('pen')}</button></li>`;
}
const group = L => on().map(a => [a, L.filter(x => x.s === a.id)]).filter(x => x[1].length).map(([a, I]) => `<div class="wg s-${a.id}"><h4>${a.subj}<small>約${hm(Math.round(I.filter(x => !ms.doneOf(x)).reduce((t, x) => t + minsOf(x), 0) / 30) * 1800)}</small></h4><ul class="wl">${I.map(row).join('')}</ul></div>`).join('');
const short = L => { const c = k => L.filter(x => k.includes(x.k)), n = k => c(k).reduce((a, x) => a + (x.n || 1), 0); return [[c(['unit', 'redo']).length, '単元'], [n(['ctm', 'nim', 'real']), '模試'], [n(['ctp', 'past', 'retry']), '過去問・解き直し']].filter(x => x[0]).map(([a, b]) => `${b}${a}`).join('　') || '復習と演習'; };
function month(m, now) {
  const L = S().master.items.filter(x => x.m === m && ms.live(x)), leg = ms.legOfMonth(m), goal = active() && aim(ms.plus(m, 1) + '-01'), G = L.filter(x => !x.s || !S().set.on.includes(x.s)), dn = L.filter(x => ms.doneOf(x)).length;
  return `<details class="fo wm1" data-wm="${m}"${open.has(m) ? ' open' : ''}><summary>${mo(m)}${m === now ? '<em>今月</em>' : ''}<small>${m <= now ? `${dn} / ${L.length} 済み` : short(L)}</small></summary>${m >= now ? `<p class="lead">${leg ? `${esc(leg.name)}: ${esc(leg.aim)}` : ''}${goal ? `<br><b>この月の終わりの目標: 偏差値${goal}</b>` : ''}</p>` : ''}${group(L)}${G.length ? `<div class="wg"><h4>全体</h4><ul class="wl">${G.map(row).join('')}</ul></div>` : ''}${m >= now ? `<details class="wwk" data-wwk="${m}"><summary>週ごとの中身</summary><div></div></details>` : ''}<button class="btn sm" data-wadd="${m}">${icon('plus')}この月に足す</button></details>`;
}
const weekHTML = m => ms.weeksOf(m).map(w => `<h4>${md(w.from).replace(/\(.+/, '')}〜${md(w.to).replace(/\(.+/, '')}</h4>${w.L.length ? `<ul class="wwl">${on().map(a => [a, w.L.filter(x => x.s === a.id)]).filter(x => x[1].length).map(([a, L]) => `<li class="s-${a.id}"><b>${a.subj}</b><span>${L.map(x => esc(x.name)).join('、')}</span></li>`).join('')}</ul>` : '<p class="empty">復習と演習</p>'}`).join('');
function fixes(P) {
  if (!P.length) return `<section><h2>直す案</h2><p class="empty">いまはありません。模試や過去問の結果を入れるか、アプリの模試を解くと、ここに出ます。</p><div class="row"><a class="btn sm" href="#edit-new">${icon('plus')}模試の成績</a><a class="btn sm" href="#past">${icon('plus')}過去問の結果</a></div></section>`;
  const A = P.filter(p => !p.ok), K = P.filter(p => p.ok);
  return `<section><div class="sh"><h2>直す案</h2>${A.length > 1 ? `<button class="btn sm" data-wall>${A.length}件とも取り入れる</button>` : ''}</div>${A.length ? `<ul class="wf">${A.map(p => `<li><h3>${esc(p.title)}</h3><p>${esc(p.why)}</p>${p.add.length ? `<p class="lead">足すもの: ${p.add.map(x => `${esc(ms.nameOf(x))}(${+x.m.slice(5)}月)`).join('、')}</p>` : ''}<div class="row"><button class="btn pri sm" data-wok="${esc(idOf(p))}">取り入れる</button><button class="btn sm" data-wno="${esc(idOf(p))}">見送る</button></div></li>`).join('')}</ul>` : ''}${K.length ? `<details class="fo"><summary>変えなくてよい結果<small>${K.length}件</small></summary><ul class="wf">${K.map(p => `<li><h3>${esc(p.title)}</h3><p>${esc(p.why)}</p></li>`).join('')}</ul><button class="btn sm" data-wread>確認しました</button></details>` : ''}</section>`;
}
export function page(main) {
  const s = S(), M = s.master, d = st.today(), ex = s.set.exam, H = t => head('全体計画', t, true);
  if (!ex || ex <= d) { main.innerHTML = H('きょうから本番まで、月ごとに') + `<div class="wrap"><section class="call"><h2>本番の日を決めましょう</h2><p>${ex ? '設定された本番の日が過ぎています。次の日程を入れると、計画を作れます。' : '志望校と本番の日が決まると、そこまでの計画を作れます。'}</p><div class="row"><button class="btn pri" data-wmk="deep">順に答えて、より詳細に作る</button><a class="btn" href="#all">志望校と日程だけ決める</a></div></section></div>`; return; }
  if (!M) { main.innerHTML = H('きょうから本番まで、月ごとに') + `<div class="wrap"><section class="call"><h2>本番までを、1回で組みます</h2><p>${ymd(ex)}までにやる単元、アプリの模試、過去問、会場の模試を、使える時間に合わせて月ごとに並べます。あとから何度でも直せます。</p><button class="btn pri" data-wnew>全体計画を作る</button></section>${pickd ? pickHTML() : ''}${active() ? '' : '<section class="note"><p>先に「学力からプラン」を入れると、いまの学力と志望校の差に合った時間と順番になります。</p><a class="btn sm" href="#auto">学力からプランへ</a></section>'}</div>`; return; }
  const now = ms.monthOf(d), all = ms.months(d, ex), past = [...new Set(M.items.map(x => x.m))].filter(m => m < now).sort(), P = ms.pending(), g = ms.progress(), later = M.items.filter(x => x.m === ms.LATER && ms.live(x)), SH = ms.shelf(), years = [...new Set(all.map(m => m.slice(0, 4)))]; if (first) { open.add(now); first = false; }
  main.innerHTML = H(`${ymd(ex)}まで、あと${st.between(d, ex)}日`) + `<div class="wrap set whole"><section class="wp"><div class="hbar" role="progressbar" aria-valuemin="0" aria-valuemax="${g.all}" aria-valuenow="${g.done}" aria-label="単元の進み"><i style="width:${g.all ? g.done / g.all * 100 : 0}%"></i></div><p><b>${g.done} / ${g.all}単元</b>　計画に入れた単元のうち、済んだ数</p></section>
  ${fixes(P)}
  ${M.mode === 'deep' ? '' : '<section class="call"><h2>より詳細にできます</h2><p>いまの学力、使える時間、持っている参考書や単語帳を入れると、教材の範囲や週ごとの中身まで決まります。自分で足したものは残ります。</p><button class="btn pri" data-wmk="deep">より詳細に作り直す</button></section>'}
  ${SH.length ? `<section><h2>教材の進め方</h2><ul class="wl wsh">${SH.map(x => `<li class="s-${x.b.s}"><span><b>${esc(x.b.name)}</b><small>${x.b.done} / ${x.b.total}${esc(x.b.unit)}　${x.from ? `${mo(x.from)}${x.from === x.to ? '' : `〜${mo(x.to)}`}` : ''}${x.later ? '　全部は入りきりません' : ''}</small></span><button class="ib" data-bked="${x.b.id}" aria-label="${esc(x.b.name)}を直す">${icon('pen')}</button></li>`).join('')}</ul><p class="lead">終わらせたい日を自分で決めた本は、その日に合わせます。日を変えたら、下の「組み直す」を押してください。</p></section>` : ''}
  <section><h2>月ごとの計画</h2>${years.map(y => `${years.length > 1 ? `<h3 class="wy">${y}年</h3>` : ''}${all.filter(m => m.startsWith(y)).map(m => month(m, now)).join('')}`).join('')}</section>
  ${later.length ? `<section><details class="fo" data-wm="later"${open.has('later') ? ' open' : ''}><summary>時間があれば<small>${later.length}件</small></summary><p class="lead">いまの時間では、本番までに入りきらないものです。単元は、志望校に出る分野なら月へ動かしてください。</p>${group(later)}</details></section>` : ''}
  ${past.length ? `<section><h2>過ぎた月</h2>${past.reverse().map(m => month(m, now)).join('')}</section>` : ''}
  <section><h2>変えた記録</h2><ul class="wlg">${M.log.slice(0, 12).map(x => `<li><time>${md(st.iso(new Date(x.t)))}</time><div><b>${esc(x.title)}</b>${x.why ? `<span>${esc(x.why)}</span>` : ''}</div></li>`).join('')}</ul>${M.prev ? '<button class="btn sm" data-wundo>1つ前にもどす</button>' : ''}</section>
  <section><h2>組み直す</h2><p>自分で足したもの、動かしたもの、解き直しは残して、これからの月を並べ直します。</p><div class="row"><button class="btn" data-wre>これからを組み直す</button>${M.mode === 'deep' ? '<button class="btn" data-wmk="deep">質問の答えを変える</button>' : ''}<button class="btn" data-wdel>${icon('trash')}全体計画を消す</button></div></section>
  <p class="lead">単元にかかる時間、月への割りふり、模試と過去問の回数は、Astrolabeの見積もりです。合格を保証するものではありません。</p></div>`;
  main.querySelectorAll('details[data-wwk]').forEach(e => { e.ontoggle = () => { if (e.open) $('div', e).innerHTML = weekHTML(e.dataset.wwk); }; });
  main.querySelectorAll('details[data-wm]').forEach(e => { e.ontoggle = () => open[e.open ? 'add' : 'delete'](e.dataset.wm); });
}
const monthOpts = cur => [...ms.months(st.today(), S().set.exam), ...(cur === ms.LATER ? [ms.LATER] : cur && cur < ms.monthOf(st.today()) ? [cur] : [])].sort().map(m => `<option value="${m}"${m === cur ? ' selected' : ''}>${m === ms.LATER ? '時間があれば' : mo(m)}</option>`).join('');
async function edit(id) {
  const x = S().master.items.find(y => y.id === id); if (!x) return; const own = x.k === 'own', cnt = ['ctm', 'nim', 'ctp', 'past', 'real'].includes(x.k);
  const v = await form(ms.nameOf(x), `${own ? `<label class="fd">すること<input name="name" required maxlength="60" value="${esc(x.name)}"></label>` : ''}<label class="fd">やる月<select name="m">${monthOpts(x.m)}</select></label>${cnt ? `<label class="fd">回数<input name="n" type="number" inputmode="numeric" min="1" max="20" required value="${x.n}"></label>` : ''}<label class="ck"><input type="checkbox" name="done"${x.done ? ' checked' : ''}>済みにする</label><label class="ck"><input type="checkbox" name="del">計画から消す</label>`);
  if (!v) return; if (v.del) { ms.edit(id, null); toast('消しました'); return; } ms.edit(id, { m: v.m, done: v.done ? 1 : 0, ...(own ? { name: v.name.trim() || x.name } : {}), ...(cnt ? { n: Math.max(1, Math.min(20, Math.round(+v.n) || 1)) } : {}) }); open.add(v.m); toast('直しました');
}
async function add(m) {
  const v = await form(`${mo(m)}に足す`, `<label class="fd">教科<select name="s">${subjOpts(on()[0]?.id, true)}</select></label><label class="fd">すること<input name="name" required maxlength="60" placeholder="学校の問題集 第3章"></label><label class="fd">かかる時間(分)<input name="min" type="number" inputmode="numeric" min="0" max="6000" step="any" placeholder="120"></label>`, '足す');
  if (!v || !v.name.trim()) return; ms.edit(null, { s: v.s, m, k: 'own', name: v.name.trim(), min: Math.max(0, Math.min(6000, Math.round(+v.min || 0))) }); open.add(m); toast('足しました');
}
/** 作った直後は、今月だけひらいた形にする */
export const fresh = () => { first = true; pickd = false; open.clear(); };
export async function click(d, t, h, go) {
  if (d.wnew !== undefined) { pickd = true; setTimeout(() => $('#wpick')?.scrollIntoView({ block: 'nearest' })); return true; }
  if (d.wmk === 'deep') { deepStart(); go('deep'); return 'keep'; }
  if (d.wmk) { if (ms.create()) { fresh(); toast('暫定の計画を作りました'); } return true; }
  if (d.wed) { await edit(d.wed); return true; } if (d.wadd) { await add(d.wadd); return true; }
  if (d.wok || d.wno) { const p = ms.pending().find(x => idOf(x) === (d.wok || d.wno)); if (p) { if (d.wok) ms.apply([p]); else ms.skip(p); toast(d.wok ? '計画に入れました' : '見送りました'); } return true; }
  if (d.wall !== undefined) { ms.apply(ms.pending().filter(p => !p.ok)); toast('まとめて入れました'); return true; } if (d.wread !== undefined) { ms.skip({ keys: ms.pending().filter(p => p.ok).flatMap(p => p.keys) }); return true; }
  if (d.wundo !== undefined) { ms.undo(); toast('もどしました'); return true; }
  if (d.wre !== undefined) { if (await ask('これからの月を並べ直します。よろしいですか?', '組み直す')) { ms.rework(); toast('組み直しました'); } return true; }
  if (d.wdel !== undefined) { if (await ask('全体計画を消します。模試・過去問・学習の記録は残ります。', '消す')) { ms.remove(); toast('消しました'); } return true; } return false;
}
