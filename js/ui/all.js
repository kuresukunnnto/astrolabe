// 一括設定: 志望校・本番の日・共通テストの日・科目を1か所で決めて、6つのアプリの計画に渡す
import { $, esc, icon, head, ymd, toast } from './dom.js';
import * as st from '../core/store.js';
import * as share from '../core/share.js';
import { APPS, LINES } from '../core/apps.js';
import { ctOf, ctDate, examYear } from '../core/plan.js';
import { FORMS } from '../core/score.js';
import { YEAR } from '../data/univ.js';
import { ALL as UNIV } from '../core/univ.js';
import { autoTarget, target } from '../core/auto.js';
const S = st.state, norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/\s/g, '');
let q = '';
/** 国公立と私立で、はじめの配点の形を分ける */
const shape = (name, ct) => /^東京大学/.test(name) ? 'todai' : ct && /^(横浜(国|市)|東京(科学|都立|農工)|一橋|電気通信|お茶の水|千葉|筑波|.*(国立|公立|市立|都立))/.test(name) ? 'koku' : ct && !/(早稲田|慶應|上智|明治|青山|立教|中央|法政)/.test(name) ? 'koku' : 'shi';
/** 受ける年の、その月日。受ける年が決まるまでは空にしておく(来春だと決めつけない) */
const dateOf = (md, y = S().set.exam ? examYear(S().set.exam) : 0) => { if (!md || !y) return ''; const [m, d] = md.split('-').map(Number), x = st.iso(new Date(y, m - 1, d)); return x > st.today() ? x : ''; };
/** 受ける年を変える。志望校の試験日も、月日はそのままで年だけ動かす */
function setYear(y) {
  const G = S().goals; for (const g of G) { const md = g.date ? g.date.slice(5) : UNIV.find(u => u[0] === g.tg)?.[2] || (g === G[0] ? '02-25' : ''); g.date = dateOf(md, y); g.t = Date.now(); }
  st.setting('exam', G[0]?.date || `${y}-02-25`); if (!S().set.start) st.setting('start', st.today());
}
/** 「政経」で「政治経済」に当たるように、とびとびの字でもよいことにする */
const skip = (w, s) => { let i = 0; for (const c of s) if (c === w[i]) i++; return i === w.length; };
const hits = () => { const W = q.split(/\s+/).map(norm).filter(Boolean); return W.length ? UNIV.map(u => { const full = norm(u[1]), all = full + ' ' + norm(u[4]); return [u, W.every(w => all.includes(w)) ? 2 : W.every(w => all.includes(w) || w.length > 1 && skip(w, full)) ? 1 : 0]; }).filter(([u, n]) => n && !S().goals.some(g => g.tg === u[0])).filter((x, i, L) => x[1] === Math.max(...L.map(y => y[1]))).slice(0, 24).map(x => x[0]) : []; };
const devOf = t => t ? `　<bdi class="nw">目標の偏差値 ${t.dev}</bdi>` : '';
const hitHTML = () => { const L = hits(), n = q.trim(); return !n ? '' : `${L.length ? `<ul class="rows ug">${L.map(u => `<li><button data-aluniv="${u[0]}"><b>${esc(u[1])}</b><span>${u[2] ? `${YEAR}年度は${u[2].replace('-', '月')}日` : '試験日は要項で'}${u[3] ? '　共通テストを使う' : ''}${devOf(autoTarget({ tg: u[0], name: u[1] }))}</span></button></li>`).join('')}</ul>` : ''}<div class="row"><button class="btn sm" data-alfree>「${esc(n)}」をそのまま足す</button></div>`; };
/** 受ける年と志望校。全体計画の「より詳細」でも使う */
export function goalsHTML() {
  const s = S().set, G = S().goals, y = new Date().getFullYear(); return `<section><h2>受ける年</h2><div class="chips">${[y, y + 1, y + 2, y + 3, y + 4].filter(n => `${n}-02-25` > st.today()).map(n => `<button class="chip" data-aly="${n}" aria-pressed="${!!s.exam && examYear(s.exam) === n}">${n}年春</button>`).join('')}</div></section>
  <section><h2>志望校</h2>${G.length ? `<ol class="alg">${G.map((g, i) => `<li><div><small>第${i + 1}志望</small><a href="#g-${g.id}"><b>${esc(g.name)}</b></a><small>${devOf(target(g)).trim() || '目標の偏差値は、まだ入っていません'}</small></div><label>試験日<input type="date" data-ald="${g.id}" value="${i ? g.date || '' : s.exam || g.date || ''}" aria-label="${esc(g.name)}の試験日"></label><div class="row">${i ? `<button class="btn sm" data-altop="${g.id}">第1志望にする</button>` : ''}<button class="btn sm gh2" data-aldel="${g.id}">外す</button></div></li>`).join('')}</ol>` : '<p class="empty">まだ決まっていなければ、ここは空のままでかまいません。本番の日だけでも設定できます。</p>'}
    <label class="fd">志望校を足す<input id="alq" class="sq" type="search" value="${esc(q)}" placeholder="例：東大、横国、早稲田 政経" autocomplete="off"></label><div id="alr">${hitHTML()}</div><p class="lead">ない学部は、名前をそのまま足せます。目標の偏差値は、主な大学なら自動で入ります。配点は、足したあとに名前を押すと直せます。</p></section>`;
}
export function subjHTML() { const s = S().set; return `<section><h2>教科と科目</h2><div class="chips">${APPS.map(a => `<button class="chip s-${a.id}" data-on="${a.id}" aria-pressed="${s.on.includes(a.id)}">${a.subj}</button>`).join('')}</div>${[['hist', '地歴公民で受ける科目'], ['sci', '理科基礎で受ける科目']].filter(([k]) => s.on.includes(k)).map(([k, n]) => `<h3>${n}</h3><div class="chips">${Object.entries(LINES[k]).filter(([l]) => !(k === 'sci' && l === 'j')).map(([l, x]) => `<button class="chip s-${k}" data-sub="${k}|${l}" aria-pressed="${s.subs[k].includes(l)}">${x}</button>`).join('')}</div>`).join('')}</section>`; }
export function bind() { const e = $('#alq'); if (e) e.oninput = () => { q = e.value; $('#alr').innerHTML = hitHTML(); }; }
export function page(main) {
  if (!S().set.exam && S().goals[0]?.date) st.setting('exam', S().goals[0].date);
  const s = S().set, G = S().goals, j = share.load(), auto = s.exam ? ctDate(examYear(s.exam)) : '', ct = ctOf(s), ready = !!s.exam;
  main.innerHTML = head('一括設定', '志望校と日程を、6つのアプリにまとめて入れる', true) + `<div class="wrap set al">
  ${goalsHTML()}
  <section><h2>日程</h2>${G.length ? '' : `<label class="fd">本番の日<input type="date" data-s="exam" value="${s.exam}"></label>`}${G.length ? `<p>本番は、第1志望の試験日${s.exam ? `(<b>${ymd(s.exam)}</b>)` : ''}です。${s.exam ? '' : '上で受ける年を選んでください。'}</p>` : ''}
    <label class="ck"><input type="checkbox" data-s="ct"${s.ct ? ' checked' : ''}>共通テストを受ける</label>
    ${s.ct && s.exam ? `<label class="fd">共通テストの1日目<input type="date" data-alct value="${ct || auto}"></label><p class="lead">${s.ctd && s.ctd !== auto ? `自分で入れた日です。<button class="lk2" data-alauto>目安(${ymd(auto)})にもどす</button>` : '1月13日以降の最初の土曜日を入れています。正式な日程が出たら、確かめて直してください。'}</p>` : ''}</section>
  ${subjHTML()}
  <section class="alb"><h2>6つのアプリ</h2><button class="btn pri" data-alset${ready ? '' : ' disabled'}>${j ? 'もう一度、全部にそろえる' : 'この内容で、全部に設定する'}</button><p class="lead">${!ready ? '受ける年を選ぶと押せます。' : j ? 'ここや志望校の画面で変えた内容は、自動で6つのアプリにも入ります。' : '一度押すと、そのあとは変えるたびに自動で入ります。'}</p>
    <ul class="als">${APPS.map(a => { const [k, t] = share.status(a.id, j), d = share.dateFor(a.id, j); return `<li class="s-${a.id} ${k}"><b>${a.full}</b><span>${t}</span>${d && k !== 'no' ? `<em>${d === j.ct && j.ct !== j.exam ? '共テ' : '本番'} ${ymd(d)}</em>` : ''}</li>`; }).join('')}</ul>
    <p class="lead">変わるのは、各アプリの計画の試験日・試験の名前・科目だけです。学習記録と、計画の進み具合は消えません。計画がまだないアプリには、開いたときに計画を作ります。アプリの側で「もとに戻す」こともできます。</p></section>
  <section><h2>つぎに</h2><p>いまの偏差値と学校の形を入れると、志望校との差から、時間と配分を自動で決めます。</p><a class="btn" href="#auto">学力からプランを組む</a></section></div>`;
  bind();
}
const need = d => { if (!st.isDate(d) || d <= st.today()) { toast('あしたより後の日を選んでください'); return false; } return true; };
function add(name, md, form, tg) { const f = FORMS[form], first = !S().goals.length, d = dateOf(md) || (first ? S().set.exam : ''); st.put('goals', { name, date: d, ct: { ...f[1] }, ctTo: f[2], ni: { ...f[3] }, line: 0, note: f[4], ...(tg ? { tg } : {}) }); q = ''; const t = target(S().goals.at(-1)); toast(t ? `足しました。目標の偏差値は${t.dev}です` : '志望校に足しました'); }
export async function click(d) {
  if (d.aluniv) { const u = UNIV.find(x => x[0] === d.aluniv); if (u) add(u[1], u[2], shape(u[1], u[3]), u[0]); return true; }
  if (d.alfree !== undefined) { const n = q.trim().slice(0, 40); if (n) add(n, '', shape(n, 1)); return true; }
  if (d.aly) { setYear(+d.aly); return true; }
  if (d.altop) { st.topGoal(d.altop); toast('第1志望にしました'); return true; }
  if (d.aldel) { st.drop('goals', d.aldel); return true; }
  if (d.alauto !== undefined) { st.setting('ctd', ''); return true; }
  if (d.alset !== undefined) { st.setting('exam', S().set.exam); st.setting('share', 1); share.publish(true); toast('設定しました。開くと変わります'); return true; }
  return false;
}
export function change(e) {
  const d = e.target.dataset, v = e.target.value;
  if (d.ald) { const g = st.find('goals', d.ald); if (g && (!v && S().goals[0] !== g || need(v))) st.put('goals', { ...g, date: v }); return true; }
  if (d.alct !== undefined) { if (need(v) && examYear(v) === examYear(S().set.exam) && v < S().set.exam) st.setting('ctd', v); else if (st.isDate(v)) toast('本番の年の、本番より前の日にしてください'); return true; }
  return false;
}
