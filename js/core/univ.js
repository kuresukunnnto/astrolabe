// 志望校の候補の全部と、名前からの難しさの見当(画面には依存しない)
import { UNIV } from '../data/univ.js';
import { MORE } from '../data/more.js';
import { LEVEL } from '../data/level.js';
/** [id, 名前, 試験日, 共通テストを使うか, さがす言葉]。形は data/univ.js と同じ */
export const ALL = [...UNIV, ...MORE.flatMap(([no, u, kw, pub, F]) => Object.keys(F).map(f => [`x-${no}-${f}`, `${u} ${f}${pub ? ' 前期' : ''}`, pub ? '2-25' : '', pub, kw]))];
const BAND = { ...LEVEL, ...Object.fromEntries(MORE.flatMap(([no, , , , F]) => Object.entries(F).map(([f, b]) => [`x-${no}-${f}`, b]))) };
export const bandOf = id => BAND[id] ?? null;
const norm = s => String(s || '').normalize('NFKC').replace(/慶応/g, '慶應').replace(/國學院大學/g, '国学院大学').replace(/[\s・、()]/g, '').toLowerCase();
/** 大学ごとの [呼び名, [[学部, 帯]]]。長い呼び名から当てる */
const TABLE = (() => { const m = new Map(); for (const u of ALL) { const [n, ...r] = u[1].split(' '), b = bandOf(u[0]); if (b === null) continue; const x = m.get(n) || { keys: new Set([norm(n)]), F: [] }; for (const k of u[4].split(' ')) if (/^[一-龠々]{2,}$|^ICU$/.test(k) && k !== '市大') x.keys.add(norm(k)); x.F.push([core(r.join('')), b]); m.set(n, x); } return [...m.values()].flatMap(x => [...x.keys].map(k => [k, x.F])).sort((a, b) => b[0].length - a[0].length); })();
function core(s) { return norm(s).replace(/(前期|後期|[ab]方式|一般選抜|一般入試|日程)/g, '').replace(/(学部|学群|学域|学科|学類)/g, ''); }
/** 自分で入れた名前から { band, by: name 学部まで / uni 大学だけ }。見当がつかなければ null */
export function guess(name) {
  // 「同志社 経済」のように「大学」を省いて空白で区切った名前も当てる
  const raw = String(name || '').normalize('NFKC').trim(), n = norm(raw.replace(/^(\S+?)(大学|大)?(\s|$)/, (m, a, b, c) => TABLE.some(([k]) => k === norm(a + '大学')) ? a + '大学' + c : m)), hit = TABLE.find(([k]) => n.startsWith(k)); if (!hit) return null;
  const rest = core(n.slice(hit[0].length).replace(/^(大学|大)/, '').replace(/^(.+?(学部|学群|学域)).+$/, (m, a) => hit[1].some(([f]) => f === core(a)) ? a : m)), F = hit[1];
  if (!rest) { const c = {}; for (const [, b] of F) c[b] = (c[b] || 0) + 1; return { band: +Object.keys(c).sort((a, b) => c[b] - c[a] || b - a)[0], by: 'uni' }; }
  const L = F.filter(([f]) => f === rest || (f.length > 1 && rest.startsWith(f)) || (rest.length > 1 && f.startsWith(rest)) || (f.length === 1 && rest.startsWith(f) && rest.length > 1 && f === '法' && /^法律/.test(rest))); if (!L.length) return null;
  L.sort((a, b) => (b[0] === rest) - (a[0] === rest) || b[0].length - a[0].length); return { band: L[0][1], by: 'name' };
}
