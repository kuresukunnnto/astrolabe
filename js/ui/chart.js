// 折れ線・棒・マス目。指やマウスで値が読め、表でも見られる
import { $, $$, esc, md } from './dom.js';
import { at, addDays, between, iso } from '../core/store.js';
const REG = new Map(); let uid = 0;
/** series: [{name, cls, dash, pts:[[日付, 値, 説明]]}]。y: [下, 上]。説明は指を合わせたときに出す */
export function line({ series, y, unit = '', h = 190, label = '', ends = false, guide = null }) {
  const S = series.filter(s => s.pts.length), id = 'ch' + (++uid); if (!S.length) return ''; REG.set(id, { S, y, unit, h, ends, guide }); if (REG.size > 60) REG.delete(REG.keys().next().value);
  const all = S.flatMap(s => s.pts.map(p => ({ s, p }))).sort((a, b) => a.p[0] < b.p[0] ? 1 : -1);
  return `<figure class="chart" id="${id}" style="--h:${h}px"><div class="plot" tabindex="0" role="img" aria-label="${esc(label)}"></div><div class="tip" hidden></div><details><summary>表で見る</summary><div class="scroll"><table><thead><tr><th>日付</th><th>種類</th><th>値</th><th>内容</th></tr></thead><tbody>${all.map(({ s, p }) => `<tr><td>${md(p[0])}</td><td>${esc(s.name)}</td><td>${+p[1].toFixed(1)}${unit}</td><td>${esc(p[2] || '')}</td></tr>`).join('')}</tbody></table></div></details></figure>`;
}
const nice = (a, b, n) => { const r = (b - a) / n, m = 10 ** Math.floor(Math.log10(r)), s = [1, 2, 2.5, 5, 10].map(x => x * m).find(x => x >= r), o = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) o.push(+v.toFixed(6)); return o; };
function draw(fig) {
  const c = REG.get(fig.id), box = $('.plot', fig); if (!c || !box.clientWidth) return; const W = box.clientWidth, H = c.h, l = 34, r = c.ends ? 78 : 18, t = 10, b = 24, D = c.S.flatMap(s => s.pts.map(p => p[0])).sort(); let a = D[0], z = D.at(-1); if (between(a, z) < 14) { a = addDays(a, -7); z = addDays(z, 7); }
  const X = d => l + between(a, d) / between(a, z) * (W - l - r), Y = v => t + (c.y[1] - v) / (c.y[1] - c.y[0]) * (H - t - b), yt = nice(c.y[0], c.y[1], 4), span = between(a, z), xt = [];
  const step = span > 1100 ? 12 : span > 500 ? 6 : span > 200 ? 3 : span > 45 ? 1 : 0; if (step) { const s = at(a); for (let d = new Date(s.getFullYear(), 0, 1); iso(d) <= z; d = new Date(d.getFullYear(), d.getMonth() + step, 1)) if (iso(d) >= a) xt.push([iso(d), d.getMonth() ? `${d.getMonth() + 1}月` : `${d.getFullYear()}年`]); } else for (let i = 0; i <= span; i += Math.max(7, Math.ceil(span / 3))) { const d = addDays(a, i); xt.push([d, `${at(d).getMonth() + 1}/${at(d).getDate()}`]); }
  let lx = -99; const xs = xt.filter(([d]) => { const x = X(d); if (x - lx < 46) return false; lx = x; return true; });
  const pts = c.S.flatMap(s => s.pts.map(p => ({ s, p, x: X(p[0]), y: Y(Math.max(c.y[0], Math.min(c.y[1], p[1]))) })));
  box.innerHTML = `<svg width="${W}" height="${H}">${yt.map(v => `<path class="gr" d="M${l} ${Y(v)}H${W - r}"/><text class="ax" x="${l - 7}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${xs.map(([d, n]) => `<text class="ax" x="${Math.min(X(d), W - 17)}" y="${H - 6}" text-anchor="middle">${n}</text>`).join('')}${c.guide !== null ? `<path class="gd" d="M${l} ${Y(c.guide)}H${W - r}"/>` : ''}<path class="cx" d="" hidden/>${c.S.map(s => { const q = pts.filter(o => o.s === s); return `<g class="${s.cls || ''}${s.dash ? ' ds' : ''}"><path class="ln" d="M${q.map(o => `${o.x.toFixed(1)} ${o.y.toFixed(1)}`).join('L')}"/>${q.map(o => `<circle class="pt" cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="4.500"/>`).join('')}${c.ends ? `<text class="en" x="${q.at(-1).x + 9}" y="${q.at(-1).y + 4}">${esc(s.name)}</text>` : ''}</g>`; }).join('')}</svg>`;
  const days = [...new Set(pts.map(o => o.p[0]))].sort(), tip = $('.tip', fig), cx = $('.cx', box); let cur = -1;
  const show = i => { cur = i; if (i < 0) { tip.hidden = true; cx.setAttribute('hidden', ''); return; } const d = days[i], q = pts.filter(o => o.p[0] === d); cx.removeAttribute('hidden'); cx.setAttribute('d', `M${X(d)} ${t}V${H - b}`); tip.replaceChildren(); const e = document.createElement('p'); e.textContent = md(d); tip.append(e); for (const o of q) { const v = document.createElement('div'), n = document.createElement('b'), m = document.createElement('span'); n.textContent = `${+o.p[1].toFixed(1)}${c.unit}`; m.textContent = o.p[2] || o.s.name; v.className = (o.s.cls || '') + (o.s.dash ? ' ds' : ''); v.append(n, m); tip.append(v); } tip.hidden = false; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, X(d) - tip.offsetWidth / 2)) + 'px'; };
  box.onpointermove = box.onpointerdown = e => { const x = e.clientX - box.getBoundingClientRect().left; let k = 0; days.forEach((d, i) => { if (Math.abs(X(d) - x) < Math.abs(X(days[k]) - x)) k = i; }); show(k); }; box.onpointerleave = () => show(-1); box.onblur = () => show(-1);
  box.onkeydown = e => { const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m) { e.preventDefault(); show(Math.max(0, Math.min(days.length - 1, (cur < 0 ? days.length : cur) + m))); } };
}
let ro = null;
/** 画面に出したあとに呼ぶ */
export function drawAll(root) { ro?.disconnect(); ro = new ResizeObserver(L => L.forEach(e => draw(e.target.parentElement))); $$('.chart .plot', root).forEach(p => ro.observe(p)); }
/** 横の棒。rows: [{name, cls, v, text, goal}] */
export const bars = (rows, max) => `<ul class="bars">${rows.map(r => `<li class="${r.cls || ''}"><span>${esc(r.name)}</span><div><i style="width:${Math.max(0, Math.min(100, max ? r.v / max * 100 : 0)).toFixed(1)}%"></i>${r.goal ? `<u style="left:${Math.min(100, r.goal / max * 100).toFixed(1)}%"></u>` : ''}</div><b>${r.text}</b></li>`).join('')}</ul>`;
/** 1日1マス。v は秒 */
export function heat(end, weeks, val, text) {
  const s = addDays(end, -((at(end).getDay() + 6) % 7) - (weeks - 1) * 7), lv = v => !v ? 0 : v < 1800 ? 1 : v < 3600 ? 2 : v < 7200 ? 3 : 4; let mo = '', pm = -1; for (let w = 0; w < weeks; w++) { const m = at(addDays(s, w * 7)).getMonth(); if (m !== pm && w < weeks - 1) mo += `<text class="ax" x="${w * 15}" y="10">${m + 1}月</text>`; pm = m; }
  let c = ''; for (let i = 0; i < weeks * 7; i++) { const d = addDays(s, i); if (d > end) break; c += `<rect class="h${lv(val(d))}" x="${Math.floor(i / 7) * 15}" y="${16 + i % 7 * 15}" width="13" height="13" rx="2" data-tip="${esc(`${md(d)}　${text(d)}`)}"><title>${esc(`${md(d)}　${text(d)}`)}</title></rect>`; }
  return `<div class="scroll heat"><svg width="${weeks * 15}" height="122" role="img" aria-label="${weeks}週間の勉強時間">${mo}${c}</svg></div><p class="hl"><span>少ない</span>${[0, 1, 2, 3, 4].map(i => `<i class="h${i}"></i>`).join('')}<span>2時間以上</span></p><p class="ht lead" role="status">マスを押すと、その日の時間が出ます。</p>`;
}
