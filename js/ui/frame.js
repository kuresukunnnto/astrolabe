// アプリを Astrolabe の中で開く。同じ住所なので、記録も通信なしの動作もそのアプリのまま
import { $, esc, icon } from './dom.js';
import { APPS, APP } from '../core/apps.js';
import { state } from '../core/store.js';
const last = {}; let cur = '';
export const url = (id, h = '') => `../${APP[id].path}/${h ? '#' + h : ''}`;
/** 情報Ⅰは公開前のことがあるので、開けるかを先に確かめる。電波がないときは前の結果を使う */
let ready = null; export const infoReady = () => ready !== false;
export async function probe() { try { const r = await fetch(url('info') + 'manifest.webmanifest', { cache: 'no-store' }); const v = r.ok; const ch = v !== ready; ready = v; return ch; } catch { return false; } }
export function open(main, id, h, go) {
  if (!APP[id]) return go('home'); if (id === 'info' && !infoReady()) { main.innerHTML = `<div class="hero slim"><div class="wrap"><div class="brand"><button class="ib" data-act="back" aria-label="もどる">${icon('back')}</button></div><div class="phead"><h1>Cipher 情報Ⅰ</h1></div></div></div><div class="wrap"><section class="call"><h2>公開の準備中です</h2><p>公開されると、ここからそのまま開けるようになります。</p></section></div>`; document.body.classList.remove('framed'); return; }
  const src = url(id, h || last[id] || ''), f = $('#fr'); cur = id; const bar = `<button class="ib" data-act="exit" aria-label="星盤へもどる">${icon('astro')}</button><div class="ft">${APPS.filter(a => state().set.on.includes(a.id) || a.id === id).map(a => `<a href="#a-${a.id}" class="s-${a.id}"${a.id === id ? ' aria-current="page"' : ''}>${a.subj}</a>`).join('')}</div><a class="ib" id="fo" href="${src}" target="_blank" rel="noopener" aria-label="別の画面で開く">${icon('out')}</a>`;
  if (f && f.dataset.id === id) { if (h) f.contentWindow.location.hash = h; $('.fb').innerHTML = bar; }
  else main.innerHTML = `<div class="frm"><div class="fb">${bar}</div><iframe id="fr" data-id="${id}" src="${src}" title="${esc(APP[id].full)}" allow="autoplay; clipboard-write; fullscreen"></iframe></div>`;
  const on = $('.ft [aria-current]'); if (on) on.parentElement.scrollLeft = on.offsetLeft - 60;
}
/** 離れるときに、見ていた場所を覚えておく */
export function leave() { const f = $('#fr'); if (!f || !cur) return; try { const h = f.contentWindow.location.hash.slice(1); last[f.dataset.id] = h && h !== 'home' ? h : ''; } catch { /* 読めないときは最初の画面から */ } cur = ''; }
