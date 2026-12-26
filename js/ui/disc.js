// ホームの星盤。実物のアストロラーベと同じ立体射影で、北緯35度の空の座標を描く
import { state, today, at, between } from '../core/store.js';
import { APPS, summary } from '../core/apps.js';
import { legs } from '../core/plan.js';
import { esc } from './dom.js';
const C = 200, R = 148, rad = Math.PI / 180, LAT = 35 * rad, EPS = 23.44 * rad, EQ = R / Math.tan(45 * rad + EPS / 2), f = v => v.toFixed(1);
const P = (r, a) => [C + r * Math.sin(a * rad), C - r * Math.cos(a * rad)];
const arc = (r, a, b) => { const [x, y] = P(r, a), [u, v] = P(r, b); return `M${f(x)} ${f(y)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${f(u)} ${f(v)}`; };
/** 高度 a の線。真上(天頂)に近いほど小さい円になる */
const alt = a => { const q = Math.sin(LAT) + Math.sin(a * rad); return `<circle cx="${C}" cy="${f(C - EQ * Math.cos(LAT) / q)}" r="${f(EQ * Math.cos(a * rad) / q)}"/>`; };
/** いまの恒星時(度)。黄道の環を、その時刻の空の向きに回す */
const sidereal = (d = new Date()) => (280.46 + 360.98564737 * (d / 864e5 - 10957.5) + 139.7) % 360;
const star = (x, y, r) => { const k = r * .2; return `<path class="star" d="M${f(x)} ${f(y - r)}Q${f(x + k)} ${f(y - k)} ${f(x + r)} ${f(y)}Q${f(x + k)} ${f(y + k)} ${f(x)} ${f(y + r)}Q${f(x - k)} ${f(y + k)} ${f(x - r)} ${f(y)}Q${f(x - k)} ${f(y - k)} ${f(x)} ${f(y - r)}Z"/>`; };
export function disc() {
  const s = state().set, d = today(), L = legs(), start = s.start || d, span = s.exam ? Math.max(1, between(start, s.exam)) : 0, left = s.exam ? between(d, s.exam) : null, p = span ? Math.max(0, Math.min(1, between(start, d) / span)) : 0;
  const ang = x => Math.max(0, Math.min(1, between(start, x) / span)) * 360, now = p * 360;
  const ticks = Array.from({ length: 72 }, (_, i) => { const [x, y] = P(R + 9, i * 5), [u, v] = P(R + (i % 6 ? 14 : 19), i * 5); return `M${f(x)} ${f(y)}L${f(u)} ${f(v)}`; }).join('');
  const marks = span ? L.slice(0, -1).filter(l => l.to > start).map(l => { const a = ang(l.to), [x, y] = P(R + 4, a), [u, v] = P(R + 26, a); return `<path class="leg" d="M${f(x)} ${f(y)}L${f(u)} ${f(v)}"><title>${esc(l.name)}　ここまで</title></path>`; }).join('') : '';
  const stars = APPS.filter(a => s.on.includes(a.id)).map((a, i, A) => { const x = summary(a.id), [cx, cy] = P(100, i * 360 / A.length), m = Math.round(x.m * 100), g = 25, len = 2 * Math.PI * g; return `<a href="#a-${a.id}" class="sj s-${a.id}" aria-label="${a.subj} ${a.name}をひらく。定着${m}%、きょう${x.today.n}問、復習${x.due}件"><circle class="hit" cx="${f(cx)}" cy="${f(cy)}" r="33"/><circle class="bg" cx="${f(cx)}" cy="${f(cy)}" r="${g}"/><circle class="gg" cx="${f(cx)}" cy="${f(cy)}" r="${g}" stroke-dasharray="${f(len * x.m)} ${f(len)}" transform="rotate(-90 ${f(cx)} ${f(cy)})"${x.m < .005 ? ' opacity="0"' : ''}/>${star(cx, cy, x.today.n ? 17 : 12)}${x.due ? `<circle class="du" cx="${f(cx + 18)}" cy="${f(cy - 18)}" r="5"/>` : ''}<text x="${f(cx)}" y="${f(cy + 40)}">${a.subj}</text></a>`; }).join('');
  const [hx, hy] = P(R - 6, now), [tx, ty] = P(50, now), [nx, ny] = P(4, now + 90), dx = nx - C, dy = ny - C;
  return `<svg class="disc" viewBox="0 0 400 400" role="group" aria-label="星盤。外側の輪は、計画を始めた日から本番までの道のり">
<defs><clipPath id="dk"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath><linearGradient id="gd" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fbe7ae"/><stop offset=".5" stop-color="#dfb25a"/><stop offset="1" stop-color="#a8762b"/></linearGradient></defs>
<circle class="mater" cx="${C}" cy="${C}" r="${R}"/><g class="net" clip-path="url(#dk)">${[0, 15, 30, 45, 60, 75].map(alt).join('')}<circle cx="${C}" cy="${C}" r="${f(EQ)}"/><circle cx="${C}" cy="${C}" r="${f(EQ * Math.tan(45 * rad - EPS / 2))}"/><path d="M${C} ${C - R}V${C + R}M${C - R} ${C}H${C + R}"/></g>
<g transform="rotate(${f(-sidereal())} ${C} ${C})"><circle class="ecl" cx="${C}" cy="${f(C - EQ * Math.tan(EPS))}" r="${f(EQ / Math.cos(EPS))}"/></g>
<circle class="rim" cx="${C}" cy="${C}" r="${R + 14}"/><path class="tk" d="${ticks}"/>${p > .002 ? `<path class="gone" d="${arc(R + 14, 0, Math.min(359.9, now))}"/>` : ''}${marks}
${span ? `<path class="hand" d="M${f(hx)} ${f(hy)}L${f(tx + dx)} ${f(ty + dy)}L${f(tx - dx)} ${f(ty - dy)}Z"/>` : ''}
<circle class="hub" cx="${C}" cy="${C}" r="50"/>${left === null ? `<a href="#setup"><circle class="hit" cx="${C}" cy="${C}" r="50"/><text class="c1" x="${C}" y="${C - 3}">航路を</text><text class="c1" x="${C}" y="${C + 17}">引く</text></a>` : left > 0 ? `<a href="#plan" aria-label="本番まであと${left}日"><text class="c0" x="${C}" y="${C - 20}">本番まで</text><text class="cn${left > 999 ? ' w4' : ''}" x="${C}" y="${C + 14}">${left}</text><text class="c0" x="${C}" y="${C + 33}">日</text></a>` : `<text class="c1" x="${C}" y="${C + 7}">${left === 0 ? '本番' : '到着'}</text>`}${stars}</svg>`;
}
