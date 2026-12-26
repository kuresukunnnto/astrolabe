// 表示の共通部品
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tt = 0; export function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }
/** 秒を「1時間20分」に */
export const hm = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)}時間${m % 60 ? m % 60 + '分' : ''}` : `${m}分`; };
export const clock = s => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const W = '日月火水木金土'; export const md = d => { const [y, m, x] = d.split('-').map(Number); return `${m}月${x}日(${W[new Date(y, m - 1, x).getDay()]})`; };
/** 遠い日は年から書く */
export const far = (d, now) => d.slice(0, 4) === now.slice(0, 4) || Date.parse(d) - Date.parse(now) < 200 * 864e5 ? md(d) : ymd(d);
export const ymd = d => { const [y, m, x] = d.split('-').map(Number); return `${y}年${m}月${x}日`; };
const P = { spark: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', play: 'M8 5l11 7-11 7z', back: 'M15 5l-7 7 7 7', right: 'M10 6l6 6-6 6', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', pen: 'M4 20l1-4L16 5l3 3L8 19z', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4', clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3', book: 'M6 4h12v16H8a2 2 0 0 1-2-2zM6 18a2 2 0 0 1 2-2h10', save: 'M12 4v11M7 11l5 5 5-5M5 20h14', phone: 'M7 3h10v18H7zM11 18h2', out: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', help: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM10 10a2 2 0 1 1 3 1.700c-.7.4-1 .8-1 1.500M12 16h.01', check: 'M5 12l5 5 9-10', astro: 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 5V2M12 7a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM7 18l10-10' };
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
/** 画面内の確認ダイアログ */
export function ask(msg, yes = 'はい', no = 'やめる') { return new Promise(res => { const d = document.createElement('dialog'); d.className = 'ask'; d.innerHTML = `<p>${esc(msg)}</p><div class="row"><button class="btn" value="0">${esc(no)}</button><button class="btn pri" value="1">${esc(yes)}</button></div>`; document.body.append(d); d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.onclose = () => { d.remove(); res(d.returnValue === '1'); }; d.showModal(); }); }
/** 入力つきのダイアログ。html の name つきの欄を集めて返す。やめたときは null */
export function form(title, html, yes = '保存') { return new Promise(res => { const d = document.createElement('dialog'); d.className = 'ask fm'; d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${html}<div class="row"><button class="btn" value="0" formnovalidate>やめる</button><button class="btn pri" value="1">${esc(yes)}</button></div></form>`; document.body.append(d); d.onclose = () => { const v = d.returnValue === '1' ? Object.fromEntries(new FormData($('form', d))) : null; d.remove(); res(v); }; d.showModal(); }); }
export async function copy(t) { try { await navigator.clipboard.writeText(t); toast('コピーしました'); } catch { toast('コピーできませんでした'); } }
export function saveFile(name, data, type = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
/** 見出しの切りかえ。画面ごとの選択を覚えておく */
const TB = {}; export const tabOf = (n, d) => TB[n] || d; export const setTab = (n, v) => { TB[n] = v; };
export const tabs = (n, items, cur) => `<div class="tabs" role="tablist">${items.map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" data-tb="${n}|${k}">${l}</button>`).join('')}</div>`;
export const head = (title, sub = '', back = false) => `<div class="hero slim"><div class="wrap">${back ? `<div class="brand"><button class="ib" data-act="back" aria-label="もどる">${icon('back')}</button></div>` : ''}<div class="phead"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div></div></div>`;
