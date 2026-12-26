// 現実の模試とアプリ内模試の比較、志望校の得点見こみ(画面には依存しない)
import { state } from './store.js';
import { APPS, appMocks } from './apps.js';
/** 成績表の科目 [名前, 教科, 標準の満点, 全体の行か] */
export const SUBJ = {
  ma: ['数学', 'math', 200, 1], ma1: ['数学I・A', 'math', 100], ma2: ['数学II・B・C', 'math', 100], en: ['英語', 'eng', 200, 1], er: ['英語リーディング', 'eng', 100], el: ['英語リスニング', 'eng', 100],
  jp: ['国語', 'jpn', 200, 1], jg: ['現代文', 'jpn', 110], jk: ['古文', 'jpn', 45], jh: ['漢文', 'jpn', 45], so: ['地歴公民・社会', 'hist', 100, 1], w: ['世界史', 'hist', 100], j: ['日本史', 'hist', 100], g: ['地理', 'hist', 100], c: ['公民', 'hist', 100],
  sc: ['理科', 'sci', 100, 1], sb: ['生物基礎', 'sci', 50], sk: ['化学基礎', 'sci', 50], se: ['地学基礎', 'sci', 50], in: ['情報Ⅰ', 'info', 100, 1],
};
export const ORG = ['河合塾 全統', '駿台', '東進', 'ベネッセ 進研', '学校・その他'];
export const TYPE = { mark: ['共通テスト型(マーク)', 'ct'], kiju: ['記述・二次型', 'ni'], test: ['定期テスト・校内', ''], mix: ['マークと記述の両方', ''] };
export const CAUSE = { know: '知識が抜けていた', way: '解き方が浮かばなかった', time: '時間が足りなかった', read: '読みちがい', slip: '計算・書き写しのミス', write: '記述で減点された' };
const val = x => x === '' || x == null || !isFinite(+x) ? null : +x;
/** 1回の模試から、ある教科の得点率と偏差値を出す。全体の行があればそれだけ、なければ科目の合計 */
export function pick(m, id) {
  const L = (m.rows || []).filter(r => SUBJ[r.s]?.[1] === id), all = L.filter(r => SUBJ[r.s][3]), R = all.length ? all.slice(0, 1) : L; if (!R.length) return null;
  const P = R.filter(r => val(r.score) !== null && val(r.max) > 0), D = R.map(r => val(r.dev)).filter(x => x !== null), sc = P.reduce((a, r) => a + +r.score, 0), mx = P.reduce((a, r) => a + +r.max, 0), av = P.length && P.every(r => val(r.avg) !== null) ? P.reduce((a, r) => a + +r.avg, 0) : null;
  if (!mx && !D.length) return null; return { d: m.date, name: m.name, org: m.org, type: m.type, id: m.id, pct: mx ? sc / mx * 100 : null, score: mx ? sc : null, max: mx || null, avg: mx && av !== null ? av / mx * 100 : null, dev: D.length ? D.reduce((a, b) => a + b, 0) / D.length : null };
}
export const realMocks = () => [...state().mocks].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.t - b.t);
export const realOf = id => realMocks().map(m => pick(m, id)).filter(Boolean);
export const latestReal = id => realOf(id).filter(x => x.type !== 'test').at(-1) || null;
const mean = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : null;
/** 偏差値は、主催が同じ模試どうしだけで比べる(受ける人の集まりがちがうため) */
export function trend(id) { const L = realOf(id).filter(x => x.dev !== null && x.type !== 'test'), a = L.at(-1); if (!a) return null; const b = L.slice(0, -1).filter(x => x.org === a.org).at(-1); return b ? { now: a, prev: b, diff: +(a.dev - b.dev).toFixed(1) } : null; }
/** 現実の模試とアプリ内模試の差。同じ形の模試どうし(マークと共テ型、記述と二次型)で比べる */
export function compare(id, kind) {
  const ks = kind ? [kind] : ['ct', 'ni'], R = realOf(id), A = appMocks(id); let best = null;
  for (const k of ks) { const r = R.filter(x => x.pct !== null && TYPE[x.type]?.[1] === k).slice(-2), a = A.filter(x => x.kind === k).slice(-3), o = { kind: k, real: mean(r.map(x => x.pct)), app: mean(a.map(x => x.pct)), nr: r.length, na: a.length }; o.gap = o.real !== null && o.app !== null ? o.app - o.real : null; if (!best || (best.gap === null && o.gap !== null) || (best.gap === null && best.nr + best.na === 0)) best = o; }
  return best;
}
/** 差の読み取り [見出し, 説明] */
export function verdict(id) {
  const c = compare(id), n = Math.round(Math.abs(c.gap ?? 0)), form = c.kind === 'ct' ? '共通テスト型' : '二次型';
  if (c.gap === null) return !c.nr && !c.na ? ['', '', 'none'] : !c.nr ? ['アプリの記録だけあります', `現実の${c.kind === 'ct' ? 'マーク模試' : '記述模試'}を入れると、差が出ます。`, 'none'] : ['現実の模試だけあります', `アプリで${form}の模試を1回解くと、差が出ます。`, 'none'];
  if (c.gap >= 12) return [`本番のほうが${n}ポイント低い`, 'アプリでは解けているのに、模試で出しきれていない形です。初めて見る題材と、時間の圧力に慣れるのが近道です。アプリの模試も、休まず通しで解いてみましょう。', 'hi'];
  if (c.gap <= -8) return [`本番のほうが${n}ポイント高い`, '本番で力を出せています。アプリの模試は、落とした大問だけをくり返すのが効率的です。', 'lo'];
  return ['ほぼ同じ', 'アプリの点が、そのまま本番の目安になっています。弱い単元をつぶした分だけ、両方が上がる形です。', 'eq'];
}
/** 模試でまちがえた原因の合計 [[原因, 数]] */
export function causes(id) { const o = {}; for (const m of state().mocks) for (const [k, n] of Object.entries(m.cause || {})) { const [a, c] = k.split(':'); if ((!id || a === id) && CAUSE[c]) o[c] = (o[c] || 0) + n; } return Object.entries(o).sort((a, b) => b[1] - a[1]); }

/* ---------- 志望校の得点見こみ ---------- */
const P = (math, eng, jpn, hist, sci, info) => ({ math, eng, jpn, hist, sci, info });
export const CT = P(200, 200, 200, 200, 100, 100);
/** ひな形 [名前, 共通テストの配点, 換算後の満点, 二次の配点, 出典や注意] */
export const FORMS = {
  todai: ['東京大学 文科(前期)', CT, 110, P(80, 120, 120, 120, 0, 0), '2027年度の募集要項の配点です。受ける年の要項で確かめてください。'],
  koku: ['国公立大学 文系', CT, 1000, P(200, 200, 200, 0, 0, 0), '共通テストは2027年度の6教科8科目・1000点です。二次の配点は例なので、志望校に合わせて直してください。'],
  shi: ['私立大学 文系3教科', P(0, 0, 0, 0, 0, 0), 0, P(0, 150, 100, 100, 0, 0), '配点は例です。志望校に合わせて直してください。'],
  ct: ['共通テストだけ', CT, 1000, P(0, 0, 0, 0, 0, 0), '2027年度の6教科8科目の配点です。'],
};
/** いまの得点率の見積もり。自分で動かした値 → 現実の模試 → アプリの模試 の順に使う */
export function rate(id, kind) {
  const s = state().est[kind]?.[id]; if (s != null) return { v: s, by: 'self' }; const c = compare(id, kind); if (c.real !== null) return { v: Math.round(c.real), by: 'real' }; if (c.app !== null) return { v: Math.round(c.app), by: 'app' }; return { v: 50, by: 'none' };
}
export const BY = { self: '自分で設定', real: '現実の模試', app: 'アプリの模試', none: '仮の値' };
const add = o => APPS.reduce((a, x) => a + (+o?.[x.id] || 0), 0);
/** 見こみ点。up は「10ポイント伸ばすと何点増えるか」の大きい順 */
export function project(g, R = rate) {
  const cs = add(g.ct), k = cs ? (+g.ctTo || cs) / cs : 0, rows = APPS.map(a => { const c = +g.ct?.[a.id] || 0, n = +g.ni?.[a.id] || 0, rc = R(a.id, 'ct'), rn = R(a.id, 'ni'); return { id: a.id, ct: c, ni: n, rc, rn, pt: c * k * rc.v / 100 + n * rn.v / 100, full: c * k + n, upc: Math.min(10, 100 - rc.v) / 100 * c * k, upn: Math.min(10, 100 - rn.v) / 100 * n }; }).filter(r => r.full > 0);
  const now = rows.reduce((a, r) => a + r.pt, 0), full = rows.reduce((a, r) => a + r.full, 0), line = +g.line || 0;
  return { now, full, line, need: line ? line - now : null, ct: rows.reduce((a, r) => a + r.ct * k * r.rc.v / 100, 0), ctFull: cs * k, ni: rows.reduce((a, r) => a + r.ni * r.rn.v / 100, 0), niFull: add(g.ni), rows, guess: rows.some(r => (r.ct && r.rc.by === 'none') || (r.ni && r.rn.by === 'none')), up: rows.flatMap(r => [r.upc ? { id: r.id, kind: 'ct', pt: r.upc } : null, r.upn ? { id: r.id, kind: 'ni', pt: r.upn } : null].filter(Boolean)).sort((a, b) => b.pt - a.pt) };
}
