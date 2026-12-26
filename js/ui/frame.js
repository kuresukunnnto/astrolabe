// アプリを Astrolabe の中で開く。同じ住所なので、記録も通信なしの動作もそのアプリのまま
import { $, esc, icon, toast } from './dom.js';
import { APPS, APP, UNIT, session } from '../core/apps.js';
import { state } from '../core/store.js';
import { linked } from '../core/link.js';
import { barHTML, panelHTML } from './link.js';
const last = {}; let cur = '', watch = 0, unit = '', job = 0;
/** 'review' は、ホームをひらいて「復習」を押すという意味の行き先 */
export const url = (id, h = '') => `../${APP[id].path}/${h ? '#' + (h === 'review' ? 'home' : h) : ''}`;
/** 情報Ⅰは公開前のことがあるので、開けるかを先に確かめる。電波がないときは前の結果を使う */
let ready = null; export const infoReady = () => ready !== false;
export async function probe() { try { const r = await fetch(url('info') + 'manifest.webmanifest', { cache: 'no-store' }); const v = r.ok; const ch = v !== ready; ready = v; return ch; } catch { return false; } }
const hashIn = () => { try { return $('#fr')?.contentWindow.location.hash.slice(1) ?? ''; } catch { return ''; } };
export function open(main, id, h, go) {
  if (!APP[id]) return go('home'); if (id === 'info' && !infoReady()) { main.innerHTML = `<div class="hero slim"><div class="wrap"><div class="brand"><button class="ib" data-act="back" aria-label="もどる">${icon('back')}</button></div><div class="phead"><h1>Cipher 情報Ⅰ</h1></div></div></div><div class="wrap"><section class="call"><h2>公開の準備中です</h2><p>公開されると、ここからそのまま開けるようになります。</p></section></div>`; document.body.classList.remove('framed'); return; }
  const src = url(id, h || last[id] || ''), f = $('#fr'), same = f && f.dataset.id === id, bar = `<button class="ib" data-act="exit" aria-label="星盤へもどる">${icon('astro')}</button><div class="ft">${APPS.filter(a => state().set.on.includes(a.id) || a.id === id).map(a => `<a href="#a-${a.id}" class="s-${a.id}"${a.id === id ? ' aria-current="page"' : ''}>${a.subj}</a>`).join('')}</div><button class="lkb" data-lopen hidden>${icon('link')}つながり</button><a class="ib" id="fo" href="${src}" target="_blank" rel="noopener" aria-label="別の画面で開く">${icon('out')}</a>`;
  cur = id; unit = ''; $('.lkp')?.remove(); const keep = same && h === 'review' && session(id) && hashIn() === 'play'; // 解いている途中なら、そのまま続ける
  if (same) { if (h && !keep) f.contentWindow.location.hash = h === 'review' ? 'home' : h; $('.fb').innerHTML = bar; }
  else main.innerHTML = `<div class="frm"><div class="fb">${bar}</div><iframe id="fr" data-id="${id}" src="${src}" title="${esc(APP[id].full)}" allow="autoplay; clipboard-write; fullscreen"></iframe></div>`;
  const on = $('.ft [aria-current]'); if (on) on.parentElement.scrollLeft = on.offsetLeft - 60;
  const my = ++job; if (h === 'review' && !keep) review(id, my); clearInterval(watch); watch = setInterval(look, 1000); look();
}
/** アプリのホームが出るのを待って「復習」を押す。解きかけの演習があるときは、消さないように押さない */
function review(id, my, n = 0) {
  if (my !== job || n > 60) return; let b = null; try { if (hashIn() === 'home') b = $('#fr').contentDocument.querySelector('[data-act="review"]'); } catch { return; }
  if (!b) { setTimeout(() => review(id, my, n + 1), 150); return; } if (session(id)) { toast('解きかけの演習があります。先に「続き」からどうぞ'); return; } b.click();
}
/** 中の画面に合わせて、つながりのボタンとコースの帯を新しくする */
function look() {
  const frm = $('.frm'); if (!frm || !cur) return; const h = hashIn(), m = /^u-(.+)$/.exec(h); if (m) unit = UNIT[`${cur}:${m[1]}`] ? m[1] : ''; else if (h !== 'play') unit = '';
  const k = $('.lkb'), has = !!unit && linked(cur, unit).length > 0; if (k && k.hidden === has) k.hidden = !has; if (!has) $('.lkp')?.remove();
  const html = barHTML(cur); let b = $('.cb'); if (!html) { b?.remove(); return; } if (!b) { b = document.createElement('div'); b.className = 'cb'; frm.append(b); } if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; }
}
export function click(d) {
  if (d.lopen !== undefined) { const p = $('.lkp'); if (p) p.remove(); else if (unit) { const e = document.createElement('div'); e.className = 'lkp'; e.innerHTML = panelHTML(cur, unit); $('.frm').append(e); $('.lkp .ib').focus(); } return 'keep'; }
  if (d.lclose !== undefined) { $('.lkp')?.remove(); $('.lkb')?.focus(); return 'keep'; } return false;
}
/** 離れるときに、見ていた場所を覚えておく */
export function leave() { clearInterval(watch); job++; const f = $('#fr'); if (!f || !cur) return; try { const h = f.contentWindow.location.hash.slice(1); last[f.dataset.id] = h && h !== 'home' ? h : ''; } catch { /* 読めないときは最初の画面から */ } cur = ''; }
