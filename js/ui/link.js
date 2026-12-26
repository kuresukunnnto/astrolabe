// アプリどうしをつなぐ画面: きょうのコース、つながる単元、まちがいと単元の結びつけ
import { $, esc, icon, head, hm, form, toast, md } from './dom.js';
import { APPS, APP, LINES, UNIT, mastery, missed, due } from '../core/apps.js';
import { state } from '../core/store.js';
import * as lk from '../core/link.js';
const on = () => APPS.filter(a => state().set.on.includes(a.id));

/* ---------- きょうのコース ---------- */
const did = e => [e.n ? `${e.n}問` : '', e.sec >= 60 ? hm(e.sec) : ''].filter(Boolean).join('　') || '飛ばしました';
/** ホームの「きょう」に出すボタン */
export function startHTML() {
  const c = lk.course(); if (c) { const x = lk.now(); return `<div class="cgo"><a class="btn pri" href="#${lk.hashOf(x)}">コースのつづき　${c.i + 1}/${c.L.length}</a><button class="btn" data-cquit>やめる</button></div>`; }
  const n = lk.plan('day').length, R = lk.plan('rev'), r = R.reduce((a, x) => a + x.n, 0); if (!n && !R.length) return '';
  return `<div class="cgo">${n > 1 ? `<button class="btn pri" data-cgo="day">${icon('play')}順番に始める</button>` : ''}${r ? `<button class="btn" data-cgo="rev">${R.length > 1 ? '全教科の' : ''}復習だけ　${r}問</button>` : ''}</div>`;
}
/** アプリの下に出す帯。進みを見ながら書きかえる */
export function barHTML(id) {
  const c = lk.course(); if (!c) return ''; const x = lk.now(), p = lk.progress(x), y = c.L[c.i + 1], here = id === x.id;
  return `<button class="ib" data-cquit aria-label="コースをやめる">${icon('close')}</button><div class="cn s-${x.id}"><b>${c.i + 1}/${c.L.length}　${esc(lk.nameOf(x))}</b><span>${p.ok ? '終わったら、次へ' : p.n ? `${p.n}${x.k === 'rev' ? ' / ' + x.n : ''}問` : x.k === 'rev' ? '復習を始めましょう' : '読んで、問題を解きましょう'}</span></div>${here ? `<button class="cx${p.ok ? ' ok' : ''}" data-cnext>${y ? `次へ<small>${APP[y.id].subj}${y.k === 'rev' ? 'の復習' : ''}</small>` : '終わる'}</button>` : `<a class="cx" href="#${lk.hashOf(x)}">もどる</a>`}`;
}
export function course(main) {
  const r = lk.result(), c = lk.course(), N = lk.nextLinks(3);
  main.innerHTML = head('きょうのコース', r ? 'おつかれさまでした' : '教科をまたいで、順番に進めます', true) + `<div class="wrap">${r ? `<section class="tiles st4"><div class="tile"><span>解いた数</span><b>${r.n}問</b></div><div class="tile"><span>時間</span><b>${hm(r.sec)}</b></div></section>` : ''}
  ${r || c ? `<section><h2>${r ? 'やったこと' : '進み具合'}</h2><ol class="cl">${(r || c).L.map((x, i) => `<li class="s-${x.id}${x.end ? ' ok' : ''}"><b>${esc(lk.nameOf(x))}</b><span>${x.end ? did(x.end) : c && i === c.i ? 'いまここ' : 'これから'}</span></li>`).join('')}</ol></section>` : '<section><p class="empty">きょうの課題と復習を、1つ終わるごとに次の教科へ進めます。</p></section>'}
  ${r?.notes ? `<a class="nb" href="#note">${icon('pen')}<span>紙のまちがいノートの見直し</span><b>${r.notes}件</b></a>` : ''}
  ${r && N.length ? `<section><h2>きょうの続きに</h2>${recHTML(N)}</section>` : ''}${startHTML()}<div class="row"><a class="btn" href="#home">星盤へ</a></div></div>`;
}

/* ---------- つながる単元 ---------- */
const uLink = u => { const m = mastery(u); return `<li class="s-${u.app}"><a href="#a-${u.app}-u-${u.id}"><b>${esc(u.name)}</b><span>${APP[u.app].subj}　${esc(LINES[u.app][u.line] || '')}${m.tried ? `　定着${Math.round(m.m * 100)}%` : ''}</span></a></li>`; };
export const recHTML = L => `<ul class="rows rec">${L.map(({ from, to, g }) => `<li class="s-${to.app}"><a href="#a-${to.app}-u-${to.id}"><b>${esc(to.name)}</b><span>${APP[to.app].subj}　「${esc(from.name)}」とつながります</span><em>${esc(g.why)}</em></a></li>`).join('')}</ul>`;
let lf = '';
export function links(main) {
  if (lf && !on().some(a => a.id === lf)) lf = ''; const N = lk.nextLinks(3), G = lk.groups(lf);
  main.innerHTML = head('つながる単元', '同じことを、ちがう教科の目で', true) + `<div class="wrap">${N.length ? `<section><h2>最近の勉強から、次に</h2>${recHTML(N)}</section>` : ''}<section><h2>つながりの一覧</h2><div class="chips"><button class="chip" data-lf="" aria-pressed="${!lf}">すべて</button>${on().map(a => `<button class="chip s-${a.id}" data-lf="${a.id}" aria-pressed="${a.id === lf}">${a.subj}</button>`).join('')}</div>${G.map(g => `<article class="lg1"><h3>${esc(g.name)}</h3><p>${esc(g.why)}</p><ul class="rows">${g.units.map(uLink).join('')}</ul></article>`).join('') || '<p class="empty">選んだ教科には、つながりがありません。</p>'}</section><p class="lead">アプリの中で単元をひらくと、上の帯に「つながり」のボタンが出ます。</p></div>`;
}
/** アプリの上に重ねて出す、その単元のつながり */
export const panelHTML = (app, id) => `<div class="lh"><h2>${esc(UNIT[app + ':' + id].name)}のつながり</h2><button class="ib" data-lclose aria-label="閉じる">${icon('close')}</button></div>${lk.linked(app, id).map(g => `<article class="lg1"><h3>${esc(g.name)}</h3><p>${esc(g.why)}</p><ul class="rows">${g.units.map(uLink).join('')}</ul></article>`).join('')}`;

/* ---------- まちがいと単元 ---------- */
/** 解き直し・まちがいノートの1件につける行。結びつけてあれば単元への入口、なければ候補 */
export function unitLine(kind, id, i, x, text) {
  if (!APP[x.s]) return ''; const key = `${kind}|${id}|${i}`, u = UNIT[x.s + ':' + x.u]; if (u) return `<p class="ul"><a href="#a-${u.app}-u-${u.id}">${icon('link')}${esc(u.name)}</a><button data-lpick="${key}" aria-label="${esc(u.name)}から、ちがう単元に変える">変える</button></p>`;
  const L = lk.suggest(x.s, text, 2); return `<p class="ul">${L.map(v => `<button class="sg" data-lset="${key}|${v.id}">${esc(v.name)}</button>`).join('')}<button data-lpick="${key}">${L.length ? 'ほかの単元' : '単元と結ぶ'}</button></p>`;
}
const itemOf = (kind, id, i) => kind === 'note' ? state().notes.find(x => x.id === id) : state().mocks.find(m => m.id === id)?.todo?.[i];
async function pick(kind, id, i) {
  const x = itemOf(kind, id, i); if (!x) return; const text = kind === 'note' ? `${x.q} ${x.memo || ''}` : x.text, cur = x.u || lk.suggest(x.s, text, 1)[0]?.id || '';
  const v = await form('どの単元の問題ですか', `<label class="fd">${APP[x.s].subj}の単元<select name="u"><option value="">結ばない</option>${lk.pickList(x.s).map(([k, L]) => `<optgroup label="${esc(k)}">${L.map(u => `<option value="${u.id}"${u.id === cur ? ' selected' : ''}>${esc(u.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`, '決める'); if (v) set(kind, id, i, v.u);
}
function set(kind, id, i, u) { lk.setUnit(kind, id, i, u); if (u) toast('結びました。きょうの課題にも出ます'); }

/* ---------- 押されたとき ---------- */
export async function click(d, t, h, go) {
  if (d.cgo) { const x = lk.start(d.cgo); if (x) go(lk.hashOf(x)); else toast('いまは課題がありません'); return 'keep'; }
  if (d.cnext !== undefined) { const x = lk.next(); go(x ? lk.hashOf(x) : 'course'); return 'keep'; }
  if (d.cquit !== undefined) { lk.quit(); const b = $('.cb'); if (b) { b.remove(); return 'keep'; } return true; }
  if (d.lf !== undefined) { lf = d.lf; return true; }
  if (d.lset) { const [k, id, i, u] = d.lset.split('|'); set(k, id, +i, u); return true; } if (d.lpick) { const [k, id, i] = d.lpick.split('|'); await pick(k, id, +i); return true; }
  return false;
}
export const change = () => false;
