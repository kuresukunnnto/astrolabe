// Claudeと計画を立てる画面: 相談の文を作って渡し、返事を貼って読みこむ
import { $, esc, icon, head, md, ask, toast } from './dom.js';
import { APP, UNIT } from '../core/apps.js';
import { state, today } from '../core/store.js';
import * as cl from '../core/claude.js';
let kind = 'week', wish = '', back = '', got = null, parts = null;
const P = () => parts ||= Object.fromEntries(Object.entries(cl.PARTS).map(([k, x]) => [k, !!x[1]])), text = () => cl.prompt({ kind, wish, parts: P() });
/** 計画の画面とホームに出す入口 */
export const cardHTML = () => { const a = cl.active(); return `<a class="ck1" href="#claude">${icon('spark')}<div><b>Claudeと立てる</b><span>${a ? `「${esc(a.title)}」を${md(a.to)}まで使っています` : 'いまの成績と進み具合をもとに相談する'}</span></div></a>`; };
export const tagHTML = on => { const a = cl.active(); return on && a ? `<p class="ait"><span>Claudeと立てた計画</span><a href="#claude">${esc(a.title)}</a></p>` : ''; };
const KN = { rev: '復習', mock: 'アプリの模試', paper: '紙の教材' };
const daysHTML = D => `<ul class="aiw">${Object.keys(D).sort().map(d => `<li><h3>${md(d)}<small>${cl.total(D[d])}分</small></h3>${D[d].map(x => `<p class="s-${x.s}"><b>${APP[x.s].subj}</b> ${esc(x.u ? UNIT[`${x.s}:${x.u}`]?.name || '' : x.k === 'paper' && x.text ? '' : KN[x.k])}${x.text ? ` ${esc(x.text)}` : ''}<small>　${x.min}分</small></p>`).join('')}</li>`).join('')}</ul>`;
const gotHTML = () => !got ? '' : got.err ? `<div class="note"><p>${esc(got.err)}</p></div>` : `<h3>${esc(got.plan.title)}</h3>${got.plan.note ? `<p>${esc(got.plan.note)}</p>` : ''}${got.skip.length ? `<div class="note"><p>そのままは使えなかったもの: ${got.skip.map(esc).join('、')}</p></div>` : ''}${got.over.length ? `<div class="note"><p>${got.over.map(md).join('・')}は、設定した時間より多くなっています。多すぎるときは、Claudeに減らしてもらってください。</p></div>` : ''}${daysHTML(got.plan.days)}<div class="row"><button class="btn pri" data-ckok>この計画を使う</button><button class="btn" data-ckno>やめる</button></div>`;
export function page(main) {
  const a = cl.active(), n = cl.ASK[kind][2], noset = !state().set.exam;
  main.innerHTML = head('Claudeと立てる', '記録をもとに相談して、返事をそのまま計画に', true) + `<div class="wrap set">
  ${a ? `<section><h2>いまの計画</h2><h3>${esc(a.title)}</h3>${a.note ? `<p>${esc(a.note)}</p>` : ''}${daysHTML(Object.fromEntries(a.D.map(d => [d, a.days[d]])))}<button class="btn sm" data-ckclr>おまかせの計画にもどす</button></section>` : ''}
  <section><h2>1. 何を頼みますか</h2><div class="chips">${Object.entries(cl.ASK).map(([k, x]) => `<button class="chip" data-ck="${k}" aria-pressed="${k === kind}">${x[0]}<small>${x[1]}</small></button>`).join('')}</div>
    <label class="fd">伝えたいこと<textarea data-ckw rows="3" maxlength="1000" placeholder="水曜は塾。数学の証明が苦手。日曜は軽めに。">${esc(wish)}</textarea></label>
    <h3>いっしょに送る記録</h3><div class="chips">${Object.entries(cl.PARTS).map(([k, x]) => `<button class="chip" data-ckp="${k}" aria-pressed="${P()[k]}">${x[0]}</button>`).join('')}</div>${noset ? '<p class="lead">本番の日と使える時間を<a href="#setup">設定</a>しておくと、計画が合いやすくなります。</p>' : ''}</section>
  <section><h2>2. Claudeに送る</h2><div class="row"><button class="btn pri" data-ckgo>コピーしてClaudeを開く</button>${navigator.share ? '<button class="btn" data-cksh>共有で送る</button>' : ''}<button class="btn" data-ckcp>コピーだけ</button></div><p class="lead">開いた画面に貼りつけて送ってください。貼って送るまで、Claudeには何も届きません。</p><details id="ckd"><summary>送る内容を見る</summary><div class="pv" id="ckt">${esc(text())}</div></details></section>
  ${n ? `<section><h2>3. 返事を読みこむ</h2><p>計画が決まったら、Claudeの返事をまるごとコピーして、ここへ。</p><label class="fd">Claudeの返事<textarea data-ckb rows="4">${esc(back)}</textarea></label><div class="row"><button class="btn" data-ckps>貼りつけて読む</button><button class="btn" data-ckrd>入れた文を読む</button></div><div id="ckg" aria-live="polite">${gotHTML()}</div></section>` : ''}
  </div>`;
}
export function input(e) { const d = e.target.dataset; if (d.ckw !== undefined) { wish = e.target.value; $('#ckt').textContent = text(); } if (d.ckb !== undefined) back = e.target.value; }
const copy = async () => { try { await navigator.clipboard.writeText(text()); return true; } catch { const d = $('#ckd'); if (d) { d.open = true; getSelection().selectAllChildren($('#ckt')); } toast('コピーできませんでした。下の文を選んでコピーしてください'); return false; } };
const readIt = () => { got = cl.parse(back); const g = $('#ckg'); g.innerHTML = gotHTML(); g.scrollIntoView({ block: 'start' }); };
export async function click(d, t, h, go) {
  if (d.ck) { kind = d.ck; got = null; if (h !== 'claude') { go('claude'); return 'keep'; } return true; }
  if (d.ckp) { P()[d.ckp] = !P()[d.ckp]; return true; }
  if (d.ckgo !== undefined) { const w = copy(); if (await w) { toast('コピーしました。Claudeに貼りつけてください'); window.open('https://claude.ai/new', '_blank', 'noopener'); } return 'keep'; }
  if (d.ckcp !== undefined) { if (await copy()) toast('コピーしました'); return 'keep'; }
  if (d.cksh !== undefined) { try { await navigator.share({ text: text() }); } catch (e) { if (e.name !== 'AbortError') toast('共有できませんでした。コピーを使ってください'); } return 'keep'; }
  if (d.ckps !== undefined) { try { back = await navigator.clipboard.readText(); $('[data-ckb]').value = back; } catch { toast('自動で貼れませんでした。欄を長押しして貼りつけてください'); $('[data-ckb]').focus(); return 'keep'; } readIt(); return 'keep'; }
  if (d.ckrd !== undefined) { readIt(); return 'keep'; }
  if (d.ckok !== undefined) { if (!got?.plan) return 'keep'; const D = Object.keys(got.plan.days).sort(); cl.apply(got.plan); got = null; back = ''; toast(D[0] <= today() ? 'きょうの課題に入れました' : `${md(D[0])}から使います`); go(D[0] <= today() ? 'home' : 'plan'); return 'keep'; }
  if (d.ckno !== undefined) { got = null; $('#ckg').innerHTML = ''; return 'keep'; }
  if (d.ckclr !== undefined) { if (await ask('きょうから先を、おまかせの計画にもどしますか?', 'もどす')) { cl.clear(); toast('もどしました'); } return true; }
  return false;
}
