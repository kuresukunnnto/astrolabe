// 全体計画の「より詳細」: 志望校・学校・学力・時間・教科・教材を順に聞いて、本番までの計画を作る
import { $, esc, icon, head, hm, form, toast } from './dom.js';
import * as st from '../core/store.js';
import * as au from '../core/auto.js';
import * as ms from '../core/master.js';
import * as kt from '../core/kit.js';
import { APPS, APP } from '../core/apps.js';
import { goalsHTML, subjHTML, bind } from './all.js';
import { bandHTML, nowHTML } from './auto.js';
import { partHTML } from './hear.js';
import { subjOpts } from './plan.js';
import { fresh } from './whole.js';
import { BOOKS } from '../data/books.js';
const S = st.state, on = () => APPS.filter(a => S().set.on.includes(a.id)); let at = 0, bs = '';
export const deepStart = () => { at = 0; };
/** 名前に語数が入っている単語帳は、量も入れておく。ほかは本人が入れる */
const WORDS = [['英単語ターゲット1900', 'eng', '語', 1900], ['英単語ターゲット1400', 'eng', '語', 1400], ['英単語ターゲット1200', 'eng', '語', 1200], ['システム英単語', 'eng', '語', 0], ['システム英単語 Basic', 'eng', '語', 0], ['必携英単語LEAP', 'eng', '語', 0], ['速読英単語 必修編', 'eng', '語', 0], ['DUO 3.0', 'eng', '文', 0], ['古文単語330', 'jpn', '語', 330], ['古文単語315', 'jpn', '語', 315]], UNITS = ['語', 'ページ', '問', '例題', 'テーマ', '講', '章', 'セクション', '文', '回'];
const NEED = { goal: ['志望校', 0], exam: ['受ける年', 0], target: ['志望校の難しさ', 0], kind: ['いまの学校', 1], now: ['いまの学力', 1] };
function kindHTML() {
  const m = au.me(), chip = (k, t) => `<button class="chip" data-aukind="${k}" aria-pressed="${m.kind === k}">${t}</button>`;
  return `<section><h2>いまの学校</h2><div class="chips">${Object.entries(au.FORM).map(([k, x]) => chip(k, k === 'chu' ? '中学生(中3など)' : x[0])).join('')}</div>${m.kind ? `<p class="lead">${au.FORM[m.kind][1]}形で組みます。</p>` : '<p class="lead">もう行く高校が決まっている人は、その高校の形を選んでもかまいません。</p>'}</section>${m.kind ? `<section class="auto"><h2>いまの学力</h2>${nowHTML()}</section>` : ''}${m.kind === 'chu' ? `<section><h2>高校入試の日</h2><p class="lead">これから受ける人だけ入れてください。その日までは、時間の6割を高校入試の勉強に回します。</p><label class="fd">試験日<input type="date" data-dhx value="${m.hx || ''}"></label></section>` : ''}`;
}
function capHTML() { const m = au.me(); return `<section><h2>いちばん使えるときの時間</h2><p class="lead">学校や仕事、睡眠をのぞいた上限です。最初から全部は使わず、時期と差に合わせて増やします。</p><div class="two">${m.cls.length ? `<label class="fd">授業や用事のある日(分)<input type="number" inputmode="numeric" min="0" max="900" step="10" data-aucap="a" value="${m.a}"></label>` : ''}<label class="fd">${m.cls.length ? 'ほかの日(分)' : '1日(分)'}<input type="number" inputmode="numeric" min="0" max="900" step="10" data-aucap="b" value="${m.b}"></label></div></section>`; }
function bookHTML() {
  const O = on(); if (!O.some(a => a.id === bs)) bs = O.some(a => a.id === 'eng') ? 'eng' : O[0]?.id || 'eng'; const B = S().books, L = kt.booksOf(bs).filter(b => !kt.owned(b)), G = [['参考書・問題集・単語帳', L.filter(b => b.st < 3)], ['過去問・予想問題', L.filter(b => b.st === 3)]];
  return `<section><h2>持っている参考書・単語帳</h2><p class="lead">使う時期の月へ、範囲を割りふります。途中まで進んでいる本は、続きから入れます。</p>${B.length ? `<ul class="nl">${B.map(b => `<li class="s-${b.s}"><div><b>${esc(b.name)}</b><span>${APP[b.s].subj}　${b.done} / ${b.total}${esc(b.unit)}${b.done >= b.total ? '　終わりました' : ''}</span></div><button class="ib" data-dbe="${b.id}" aria-label="${esc(b.name)}を直す">${icon('pen')}</button></li>`).join('')}</ul>` : '<p class="empty">まだ入っていません。なければ、このまま次へ進んでください。</p>'}<button class="btn" data-dbe="">${icon('plus')}名前を入れて足す</button></section>
  <section><h2>一覧から選ぶ</h2><div class="chips">${O.map(a => `<button class="chip s-${a.id}" data-dbs="${a.id}" aria-pressed="${a.id === bs}">${a.subj}</button>`).join('')}</div>${G.filter(x => x[1].length).map(([t, X], i) => `<details class="fo"${i ? '' : ' open'}><summary>${t}<small>${X.length}冊</small></summary><ul class="dbk">${X.map(b => `<li><button data-dbk="${b.id}">${icon('plus')}<span>${esc(b.name)}<small>${esc(b.pub)}</small></span></button></li>`).join('')}</ul></details>`).join('')}</section>`;
}
const STEP = [
  ['志望大学', () => `${goalsHTML()}${S().goals.length ? `<section class="auto"><h2>第1志望の目標</h2>${bandHTML()}</section>` : ''}`],
  ['いまの学校と学力', kindHTML],
  ['使える時間', () => capHTML() + partHTML(0) + partHTML(1)],
  ['1週間の予定', () => partHTML(2) + partHTML(3) + partHTML(5)],
  ['教科ごとの進み具合', () => subjHTML() + partHTML(8) + partHTML(7) + partHTML(9)],
  ['参考書と単語帳', bookHTML],
  ['勉強のしかた', () => partHTML(4) + partHTML(10) + partHTML(11)],
  ['確かめて作る', sumHTML],
];
function sumHTML() {
  const p = au.build(), A = au.answers(), B = S().books.filter(b => b.done < b.total && S().set.on.includes(b.s)), g = S().goals[0], ok = !p.need.length;
  return `<section class="alb"><h2>この内容で作ります</h2>${ok ? `<dl class="aut"><div><dt>第1志望</dt><dd>${esc(g.name)}(目標の偏差値 ${p.t.dev})</dd></div><div><dt>いま</dt><dd>${au.FORM[au.me().kind][0]}　${p.n.by === 'none' ? '学力は入れずに、土台から' : `偏差値 ${p.n.dev}${p.n.rough ? '前後(大学受験での推定)' : ''}`}</dd></div><div><dt>本番まで</dt><dd>${p.left}日　${au.HARD[p.hard]}</dd></div><div><dt>時間</dt><dd>はじめは週に${hm(p.week * 60)}。本番に近づくほど増えます。</dd></div><div><dt>教材</dt><dd>${B.length ? `${B.slice(0, 5).map(b => `「${esc(b.name)}」`).join('')}${B.length > 5 ? `ほか${B.length - 5}冊` : ''}` : 'なし(アプリだけで組みます)'}</dd></div></dl>${p.hard >= 4 ? '<p>この期間で伸ばすには、かなり大きな差です。受ける年、科目の少ない方式、ほかの志望校も並べて考えるのをおすすめします。</p>' : ''}${p.week ? '' : '<p>使える時間が0分になっています。「使える時間」を見直してください。</p>'}<button class="btn pri" data-dmake>本番までの計画を作る</button><p class="lead">1日の時間と教科の配分も、この内容に合わせて変わります。${S().master ? 'いまの全体計画は作り直しますが、自分で足したものは残り、1つ前にももどせます。' : ''}時間や割りふりはAstrolabeの見積もりで、合格を約束するものではありません。</p>` : `<p>あと少しです。次の答えを入れると作れます。</p><div class="row">${p.need.map(k => `<button class="btn" data-dgo="${NEED[k][1]}">${NEED[k][0]}を入れる</button>`).join('')}</div>`}</section>
  ${A.length ? `<section><h2>答えのまとめ</h2><dl class="aut">${A.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>` : ''}`;
}
export function page(main) {
  const n = STEP.length, [t, f] = STEP[at];
  main.innerHTML = head(t, `より詳細な全体計画　${at + 1} / ${n}`, true) + `<div class="wrap set hear al deep"><div class="hbar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${at + 1}" aria-label="質問の進み"><i style="width:${(at + 1) / n * 100}%"></i></div>${f()}<div class="row">${at ? `<button class="btn" data-dgo="${at - 1}">前へ</button>` : ''}${at < n - 1 ? `<button class="btn pri" data-dgo="${at + 1}">次へ</button>` : ''}</div>${at < n - 1 ? `<p class="lead">わからない所は、空のまま次へ進めます。${at > 1 && at < n - 2 ? `<button class="lk2" data-dgo="${n - 1}">残りを飛ばして作る</button>` : ''}</p>` : ''}</div>`; bind();
}
async function edit(id, g) {
  const b = id ? st.find('books', id) : g ? { name: g.name.slice(0, 40), s: g.s, unit: g.unit, total: g.n || '', done: 0, bk: g.id } : { name: '', s: bs, unit: '語', total: '', done: 0 };
  const p = form(id ? '教材を直す' : '持っている教材を足す', `${g ? `<p><b>${esc(g.name)}</b></p>` : `<label class="fd">名前<input name="name" required maxlength="40" list="dbw" value="${esc(b.name)}" placeholder="例：システム英単語"></label><datalist id="dbw">${WORDS.map(w => `<option value="${w[0]}">`).join('')}</datalist><label class="fd">教科<select name="s">${subjOpts(b.s, true)}</select></label>`}<div class="two"><label class="fd">全体の量<input name="total" type="number" inputmode="numeric" min="1" max="99999" required value="${b.total}"></label><label class="fd">単位<select name="unit">${[...new Set([b.unit, ...UNITS])].map(u => `<option${u === b.unit ? ' selected' : ''}>${u}</option>`).join('')}</select></label></div><label class="fd">終わった所(まだなら0)<input name="done" type="number" inputmode="numeric" min="0" max="99999" value="${b.done}"></label>${id ? '<label class="ck"><input type="checkbox" name="del">この教材を消す</label>' : ''}`, id ? '保存' : '足す');
  const N = $('dialog [name=name]'); if (N && !id) N.oninput = () => { const w = WORDS.find(x => x[0] === N.value.trim()); if (!w) return; $('dialog [name=s]').value = w[1]; $('dialog [name=unit]').value = w[2]; if (w[3]) $('dialog [name=total]').value = w[3]; };
  const v = await p; if (!v) return; if (v.del) { st.drop('books', id); toast('消しました'); return; }
  const total = Math.max(1, Math.round(+v.total) || 1), done = Math.max(0, Math.min(total, Math.round(+v.done) || 0)), name = (v.name ?? b.name).trim() || '教材'; st.put('books', { by: '', ...b, name, s: v.s || b.s, unit: v.unit, total, done, ...(id && done === b.done ? {} : { from: done, log: {} }) }); toast(id ? '直しました' : '足しました');
}
export async function click(d, t, h, go) {
  if (d.dgo) { at = +d.dgo; page($('#main')); scrollTo(0, 0); return 'keep'; }
  if (d.dbs) { bs = d.dbs; return true; } if (d.dbk) { await edit('', BOOKS.find(b => b.id === d.dbk)); return true; } if (d.dbe !== undefined) { await edit(d.dbe); return true; }
  if (d.dmake !== undefined) { if (au.start() && ms.create('deep')) { fresh(); at = 0; toast('本番までの計画を作りました'); go('whole'); return 'keep'; } toast('足りない答えがあります'); return true; } return false;
}
export function change(e) { const d = e.target.dataset, v = e.target.value; if (d.dhx === undefined) return false; if (v && (!st.isDate(v) || v <= st.today())) toast('あしたより後の日を選んでください'); else au.setMe({ hx: v }); return true; }
