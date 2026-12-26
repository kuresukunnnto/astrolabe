// 模試: 現実の模試の記録と、アプリ内模試との比較
import { $, esc, icon, head, tabs, tabOf, hm, md, ymd, form, ask, toast } from './dom.js';
import * as st from '../core/store.js';
import { APPS, APP, appMocks, allAppMocks, ENTRY } from '../core/apps.js';
import { SUBJ, ORG, TYPE, CAUSE, pick, realMocks, realOf, latestReal, trend, compare, verdict, causes } from '../core/score.js';
import { events } from '../core/plan.js';
import { evRow } from './plan.js';
import { unitLine } from './link.js';
import { line, bars, drawAll } from './chart.js';
const S = st.state, n1 = x => x == null ? '' : String(+(+x).toFixed(1)), KN = { ct: '共テ型', ni: '二次型', part: '部分練習' };
let ds = '';
export function page(main) {
  const t = tabOf('mock', 'c'); main.innerHTML = head('模試', '現実の模試とアプリの模試を、並べてくらべる') + `<div class="wrap">${tabs('mock', [['c', 'くらべる'], ['r', '現実の模試'], ['a', 'アプリの模試'], ['e', '予定']], t)}${{ c: cmp, r: real, a: app, e: sched }[t]()}</div>`; drawAll(main);
}
function cmp() {
  const on = APPS.filter(a => S().set.on.includes(a.id)), has = on.filter(a => realOf(a.id).some(x => x.pct !== null) || appMocks(a.id).some(m => m.kind !== 'part')), none = on.filter(a => !has.includes(a));
  const dev = on.filter(a => realOf(a.id).some(x => x.dev !== null)), tot = S().mocks.some(m => +m.tot?.dev), cs = causes();
  if (!has.length && !dev.length && !tot) return `<section class="call"><h2>まず、1回分の成績を</h2><p>学校や塾の模試の成績表を見ながら、点数と偏差値を入れてください。アプリで解いた共通テスト型・二次型の模試は、自動でここに並びます。</p><a class="btn pri" href="#edit-new">模試の成績を入れる</a></section><section><h2>アプリで模試を解く</h2>${entries()}</section>`;
  const cur = ds && (ds === 'tot' ? tot : dev.some(a => a.id === ds)) ? ds : dev[0]?.id || (tot ? 'tot' : ''), all = realMocks(), y = [30, 80];
  const pts = cur === 'tot' ? all.filter(m => +m.tot?.dev).map(m => ({ d: m.date, dev: +m.tot.dev, org: m.org, name: m.name })) : cur ? realOf(cur).filter(x => x.dev !== null) : []; if (pts.length) { y[0] = Math.min(35, Math.floor((Math.min(...pts.map(p => p.dev)) - 3) / 5) * 5); y[1] = Math.max(75, Math.ceil((Math.max(...pts.map(p => p.dev)) + 3) / 5) * 5); }
  const orgs = ORG.filter(o => pts.some(p => p.org === o));
  // 差の読み取りは、同じ結果の教科をまとめて1度だけ書く
  const V = {}; for (const a of has) { const [, p, k] = verdict(a.id); if (k !== 'none') (V[k] ||= [p, []])[1].push(a.subj); } const why = Object.entries(V).map(([k, [p, L]]) => `<div class="why"><h3>${{ hi: '本番のほうが低い', lo: '本番のほうが高い', eq: 'ほぼ同じ' }[k]}　${L.join('・')}</h3><p>${p}</p></div>`).join('');
  return `<section><div class="sh"><h2>得点率</h2><p class="lg"><span><i class="k1"></i>現実の模試</span><span><i class="k2"></i>アプリの模試</span></p></div><div class="cards">${has.map(a => { const [h, p, k] = verdict(a.id), c = compare(a.id), R = realOf(a.id).filter(x => x.pct !== null).map(x => [x.d, x.pct, `${x.name}${x.score !== null ? `(${n1(x.score)}/${n1(x.max)})` : ''}`]), A = appMocks(a.id).filter(m => m.kind === c.kind).map(m => [m.d, m.pct, m.name]); return `<article class="card s-${a.id}"><div class="ct"><h3>${a.subj}</h3>${c.gap !== null ? `<p class="gap ${k}">${k === 'eq' ? '' : `<i>${k === 'hi' ? '▼' : '▲'}</i>`}${h}</p>` : ''}</div>${line({ series: [{ name: '現実の模試', pts: R }, { name: 'アプリの模試', dash: 1, pts: A }], y: [0, 100], unit: '%', h: 170, label: `${a.subj}の得点率。現実${R.length}回、アプリ${A.length}回` })}${c.gap === null ? `<p class="lead">${h}。${p}</p>` : ''}</article>`; }).join('')}</div>${why}${none.length ? `<p class="lead">${none.map(a => a.subj).join('・')}は、まだ記録がありません。</p>` : ''}<p class="lead">現実の模試は直近2回、アプリは直近3回の平均で比べます。マーク模試は共通テスト型と、記述模試は二次型とだけ比べます。難しさは同じではないので、差の大きさより、差が縮まっているかを見てください。</p></section>
  ${cur ? `<section><h2>偏差値の動き</h2><div class="chips">${dev.map(a => `<button class="chip s-${a.id}" data-ds="${a.id}" aria-pressed="${a.id === cur}">${a.subj}</button>`).join('')}${tot ? `<button class="chip" data-ds="tot" aria-pressed="${cur === 'tot'}">総合</button>` : ''}</div>${orgs.length > 1 ? `<p class="lg">${orgs.map(o => `<span class="o${ORG.indexOf(o)}"><i class="k1"></i>${o}</span>`).join('')}</p>` : ''}${line({ series: orgs.map(o => ({ name: o, cls: 'o' + ORG.indexOf(o), pts: pts.filter(p => p.org === o).map(p => [p.d, p.dev, `${p.name}　${o}`]) })), y, h: 220, guide: 50, label: '偏差値の動き' })}<p class="lead">偏差値は、受ける人の集まりで変わります。線は主催が同じ模試どうしだけを結んでいます。</p></section>` : ''}
  ${cs.length ? `<section><h2>まちがいの原因</h2>${bars(cs.map(([c, n]) => ({ name: CAUSE[c], v: n, text: n + '問' })), cs[0][1])}</section>` : ''}
  <section><h2>アプリで模試を解く</h2>${entries()}</section>`;
}
const entries = () => `<ul class="ent">${APPS.filter(a => S().set.on.includes(a.id)).map(a => `<li class="s-${a.id}"><b>${a.subj}</b><div>${ENTRY[a.id].map(([n, t, h]) => `<a class="chip" href="#a-${a.id}-${h}">${n}${t ? `<small>${t}</small>` : ''}</a>`).join('')}</div></li>`).join('')}</ul>`;
const totTxt = m => [m.tot?.score !== '' && m.tot?.score != null ? `${m.tot.score}${m.tot.max ? '/' + m.tot.max : ''}点` : '', m.tot?.dev ? `偏差値${m.tot.dev}` : ''].filter(Boolean).join('　');
function real() {
  const L = realMocks().reverse(); return `<section><div class="sh"><h2>現実の模試</h2><a class="btn pri sm" href="#edit-new">${icon('plus')}成績を入れる</a></div>${L.length ? `<ul class="mk">${L.map(m => { const P = APPS.map(a => [a, pick(m, a.id)]).filter(x => x[1]), left = (m.todo || []).filter(x => !x.done).length; return `<li><a href="#m-${m.id}"><time>${ymd(m.date)}</time><b>${esc(m.name)}</b><span>${esc(m.org)}　${TYPE[m.type]?.[0] || ''}${totTxt(m) ? '　' + esc(totTxt(m)) : ''}</span><p>${P.map(([a, x]) => `<i class="s-${a.id}">${a.subj} ${x.dev !== null ? n1(x.dev) : Math.round(x.pct) + '%'}</i>`).join('')}</p>${left ? `<em class="warn">解き直し あと${left}件</em>` : ''}</a></li>`; }).join('')}</ul>` : '<p class="empty">まだありません。前に受けた模試も、成績表があれば日付をさかのぼって入れられます。</p>'}</section>`;
}
let af = '';
function app() {
  const all = allAppMocks(), L = all.filter(m => !af || m.app === af); return `<section><h2>アプリの模試</h2>${all.length ? `<div class="chips"><button class="chip" data-af="" aria-pressed="${!af}">すべて</button>${APPS.filter(a => all.some(m => m.app === a.id)).map(a => `<button class="chip s-${a.id}" data-af="${a.id}" aria-pressed="${af === a.id}">${a.subj}</button>`).join('')}</div><ul class="mk am">${L.slice(0, 60).map(m => `<li class="s-${m.app}"><div><time>${md(m.d)}</time><b>${esc(m.name)}</b><span>${APP[m.app].subj}　${KN[m.kind]}${m.sec ? '　' + hm(m.sec) : ''}${m.parts.length ? '　' + m.parts.map(p => `${esc(p[0])} ${p[1]}/${p[2]}`).join('　') : ''}</span></div><strong>${n1(m.score)}<small>/${n1(m.max)}</small></strong></li>`).join('')}</ul><p class="lead">「部分練習」は、本番と構成がちがうので、比較のグラフには入れていません。</p>` : '<p class="empty">この端末のアプリで模試を解くと、ここに自動で並びます。</p>'}</section><section><h2>模試を解く</h2>${entries()}</section>`;
}
function sched() { const d = st.today(), L = events().filter(e => e.kind === 'mock'), F = L.filter(e => e.date >= d), O = L.filter(e => e.date < d && !S().mocks.some(m => m.ev === e.id)).reverse(); return `<section><h2>これから受ける模試</h2>${F.length ? `<ul class="evs">${F.map(e => evRow(e)).join('')}</ul>` : '<p class="empty">申し込んだ模試の日を入れておきましょう。</p>'}<button class="btn" data-evadd>予定を足す</button></section>${O.length ? `<section><h2>結果がまだの模試</h2><ul class="evs">${O.map(e => `<li class="ev"><time>${md(e.date)}</time><div><b>${esc(e.name)}</b></div><a class="btn sm" href="#edit-ev-${e.id}">成績を入れる</a></li>`).join('')}</ul></section>` : ''}`; }

/* ---------- 入力 ---------- */
let F = null, fid = null;
const row = s => ({ s, score: '', max: SUBJ[s][2], avg: '', dev: '' });
export function edit(main, id) {
  if (fid !== id || !F) { fid = id; const ev = id.startsWith('ev-') ? st.find('ev', id.slice(3)) : null, m = st.find('mocks', id), prev = realMocks().at(-1); F = m ? JSON.parse(JSON.stringify(m)) : { name: ev?.name || '', date: ev?.date || st.today(), org: prev?.org || ORG[0], type: 'mark', rows: (prev?.rows || []).length ? prev.rows.map(r => ({ ...row(r.s), max: r.max })) : ['en', 'ma', 'jp'].map(row), tot: { score: '', max: '', dev: '', rank: '' }, judge: [], memo: '', ...(ev ? { ev: ev.id } : {}) }; F.tot ||= {}; F.judge ||= []; }
  const goals = S().goals, i = (k, v, x = '') => `<input data-f="${k}" value="${esc(v ?? '')}" ${x}>`, num = 'type="number" inputmode="decimal" min="0" step="any"';
  main.innerHTML = head(S().mocks.some(m => m.id === id) ? '成績を直す' : '模試の成績を入れる', 'わかる所だけで大丈夫です', true) + `<div class="wrap set">
  <section><label class="fd">模試の名前${i('name', F.name, 'maxlength="50" placeholder="第2回 全統高1模試"')}</label><div class="two"><label class="fd">受けた日${i('date', F.date, 'type="date"')}</label><label class="fd">主催<select data-f="org">${ORG.map(o => `<option${o === F.org ? ' selected' : ''}>${o}</option>`).join('')}</select></label></div><label class="fd">種類<select data-f="type">${Object.entries(TYPE).map(([k, [n]]) => `<option value="${k}"${k === F.type ? ' selected' : ''}>${n}</option>`).join('')}</select></label></section>
  <section><h2>教科ごとの成績</h2><div class="gr"><div class="gh"><span>科目</span><span>得点</span><span>満点</span><span>平均点</span><span>偏差値</span><span></span></div>${F.rows.map((r, k) => `<div class="s-${SUBJ[r.s][1]}"><select data-f="rows.${k}.s" aria-label="科目">${Object.entries(SUBJ).map(([s, x]) => `<option value="${s}"${s === r.s ? ' selected' : ''}>${x[0]}</option>`).join('')}</select>${[['score', '得点'], ['max', '満点'], ['avg', '平均点'], ['dev', '偏差値']].map(([c, l]) => i(`rows.${k}.${c}`, r[c], `${num} aria-label="${SUBJ[r.s][0]}の${l}"`)).join('')}<button class="ib" data-rdel="${k}" aria-label="${SUBJ[r.s][0]}の行を消す">${icon('close')}</button></div>`).join('')}</div><button class="btn sm" data-radd>${icon('plus')}科目を足す</button><p class="lead">「数学」「英語」のような全体の行と、「数学I・A」のような科目の行が両方あるときは、比較には全体の行を使います。</p></section>
  <section><h2>総合</h2><div class="four">${[['score', '得点'], ['max', '満点'], ['dev', '偏差値'], ['rank', '順位']].map(([c, l]) => `<label class="fd">${l}${i('tot.' + c, F.tot[c], num)}</label>`).join('')}</div></section>
  <section><h2>志望校の判定</h2>${F.judge.map((j, k) => `<div class="two jd"><label class="fd">志望校${i(`judge.${k}.name`, j.name, 'list="gl" maxlength="40"')}</label><label class="fd">判定<select data-f="judge.${k}.j">${['', 'A', 'B', 'C', 'D', 'E'].map(x => `<option${x === j.j ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>`).join('')}<datalist id="gl">${goals.map(g => `<option value="${esc(g.name)}">`).join('')}</datalist><button class="btn sm" data-jadd>${icon('plus')}志望校を足す</button></section>
  <section><h2>ひとこと</h2><textarea data-f="memo" rows="3" maxlength="500" placeholder="時間配分、体調、次に試したいこと">${esc(F.memo || '')}</textarea></section>
  <div class="row"><button class="btn pri" data-msave>保存する</button><button class="btn" data-mcancel>やめる</button></div></div>`;
}
const setF = (k, v) => { const p = k.split('.'); let o = F; while (p.length > 1) o = o[p.shift()]; o[p[0]] = v; };
export function input(e) { const k = e.target.dataset.f; if (k && F) setF(k, e.target.value); }
export function change(e) { const k = e.target.dataset.f; if (!k || !F) return false; setF(k, e.target.value); if (/^rows\.\d+\.s$/.test(k)) { F.rows[+k.split('.')[1]].max = SUBJ[e.target.value][2]; return true; } return 'keep'; }

/* ---------- 1回分 ---------- */
let cs = '';
export function detail(main, id, go) {
  const m = st.find('mocks', id); if (!m) return go('mock'); const P = APPS.map(a => [a, pick(m, a.id)]).filter(x => x[1]), sub = P.some(([a]) => a.id === cs) ? cs : P[0]?.[0].id || 'math', old = realMocks().filter(x => x.org === m.org && x.type === m.type && x.date < m.date).at(-1), T = m.todo || [];
  main.innerHTML = head(esc(m.name), `${ymd(m.date)}　${esc(m.org)}　${TYPE[m.type]?.[0] || ''}`, true) + `<div class="wrap">
  ${totTxt(m) || m.judge?.some(j => j.name) ? `<section class="tiles">${totTxt(m) ? `<div class="tile"><span>総合</span><b>${esc(totTxt(m))}</b>${m.tot.rank ? `<span>${esc(m.tot.rank)}位</span>` : ''}</div>` : ''}${(m.judge || []).filter(j => j.name).map(j => `<div class="tile"><span>${esc(j.name)}</span><b>${j.j ? j.j + '判定' : '判定なし'}</b></div>`).join('')}</section>` : ''}
  <section><h2>教科ごと</h2><div class="scroll"><table class="tb"><thead><tr><th>科目</th><th>得点</th><th>平均</th><th>偏差値</th>${old ? '<th>前回から</th>' : ''}</tr></thead><tbody>${m.rows.filter(r => r.score !== '' || r.dev !== '').map(r => { const o = old?.rows.find(x => x.s === r.s), df = o && +o.dev && +r.dev ? +(r.dev - o.dev).toFixed(1) : null; return `<tr class="s-${SUBJ[r.s][1]}"><th><i class="dot"></i>${SUBJ[r.s][0]}</th><td>${r.score !== '' ? `${esc(r.score)}<small>/${esc(r.max)}</small>` : ''}</td><td>${esc(r.avg ?? '')}</td><td><b>${esc(r.dev ?? '')}</b></td>${old ? `<td>${df === null ? '' : df > 0 ? `▲${df}` : df < 0 ? `▼${-df}` : '同じ'}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>${old ? `<p class="lead">前回は、同じ主催・同じ種類の「${esc(old.name)}」です。</p>` : ''}</section>
  <section><h2>解き直し</h2><ul class="td">${T.map((x, i) => `<li class="s-${x.s}${x.done ? ' ok' : ''}"><button data-tdo="${i}" aria-pressed="${!!x.done}" aria-label="解き直した">${icon('check')}</button><div><b>${esc(x.text)}</b><span>${APP[x.s]?.subj || ''}</span>${x.done ? '' : unitLine('todo', m.id, i, x, x.text)}</div><button class="ib" data-tdel="${i}" aria-label="消す">${icon('close')}</button></li>`).join('')}</ul>${T.length ? '' : '<p class="empty">落とした大問を、1つずつ書き出しておきましょう。全部に印がつくまでが模試です。</p>'}<button class="btn sm" data-tadd>${icon('plus')}解き直す問題を足す</button>${T.some(x => !x.done) ? '<p class="lead">単元と結ぶと、直すまできょうの課題に先に出ます。</p>' : ''}</section>
  <section><h2>落とした原因</h2><div class="chips">${P.map(([a]) => `<button class="chip s-${a.id}" data-cs="${a.id}" aria-pressed="${a.id === sub}">${a.subj}</button>`).join('')}</div><ul class="cnt">${Object.entries(CAUSE).map(([k, n]) => `<li><span>${n}</span><button data-cc="${sub}:${k}|-1" aria-label="${n}を減らす">−</button><b>${m.cause?.[sub + ':' + k] || 0}</b><button data-cc="${sub}:${k}|1" aria-label="${n}を増やす">＋</button></li>`).join('')}</ul><p class="lead">まちがえた問題の数を、原因ごとに数えます。模試を重ねると、直すべきくせが見えてきます。</p></section>
  ${m.memo ? `<section><h2>ひとこと</h2><p class="pre">${esc(m.memo)}</p></section>` : ''}
  <section class="note"><p>この結果から、次の1週間を立て直しませんか?</p><button class="btn sm" data-ck="mock">Claudeに相談する</button></section>
  <div class="row"><a class="btn" href="#edit-${m.id}">${icon('pen')}直す</a><button class="btn" data-mdel="${m.id}">${icon('trash')}消す</button></div></div>`;
}
export async function click(d, t, h, go) {
  if (d.ds) { ds = d.ds; return true; } if (d.af !== undefined) { af = d.af; return true; } if (d.cs) { cs = d.cs; return true; }
  if (d.radd !== undefined) { const u = F.rows.map(r => r.s); F.rows.push(row(Object.keys(SUBJ).find(s => !u.includes(s)) || 'ma')); return true; } if (d.rdel) { F.rows.splice(+d.rdel, 1); return true; } if (d.jadd !== undefined) { const u = F.judge.map(j => j.name); F.judge.push({ name: S().goals.find(g => !u.includes(g.name))?.name || '', j: '' }); return true; }
  if (d.mcancel !== undefined) { F = null; const m = st.find('mocks', fid); go(m ? 'm-' + m.id : 'mock'); return 'keep'; }
  if (d.msave !== undefined) {
    if (!st.isDate(F.date)) { toast('受けた日を入れてください'); return 'keep'; } const bad = F.rows.find(r => r.score !== '' && !(+r.max > 0 && +r.score <= +r.max)); if (bad) { toast(`${SUBJ[bad.s][0]}の得点と満点を確かめてください`); return 'keep'; }
    F.rows = F.rows.filter(r => r.score !== '' || r.dev !== ''); F.judge = F.judge.filter(j => j.name.trim()); if (!F.rows.length && !F.tot.dev && !F.tot.score) { F.rows = ['en', 'ma', 'jp'].map(row); toast('点数か偏差値を、1つは入れてください'); return true; }
    F.name = F.name.trim() || `${F.org} ${md(F.date)}`; const m = st.put('mocks', F); F = null; toast('保存しました'); go('m-' + m.id); return 'keep';
  }
  const m = h.startsWith('m-') ? st.find('mocks', h.slice(2)) : null; if (!m) return false;
  if (d.mdel) { if (await ask(`「${m.name}」の記録を消しますか? 元には戻せません。`, '消す')) { st.drop('mocks', m.id); go('mock'); } return 'keep'; }
  if (d.tadd !== undefined) { const v = await form('解き直す問題', `<label class="fd">教科<select name="s">${APPS.map(a => `<option value="${a.id}">${a.subj}</option>`).join('')}</select></label><label class="fd">問題<input name="text" required maxlength="60" placeholder="第3問(2) 確率"></label>`, '足す'); if (v && v.text.trim()) { (m.todo ||= []).push({ s: v.s, text: v.text.trim(), done: 0 }); st.put('mocks', m); } return true; }
  if (d.tdo) { const x = m.todo[+d.tdo]; x.done = x.done ? 0 : Date.now(); st.put('mocks', m); return true; } if (d.tdel) { m.todo.splice(+d.tdel, 1); st.put('mocks', m); return true; }
  if (d.cc) { const [k, n] = d.cc.split('|'), c = m.cause ||= {}; c[k] = Math.max(0, (c[k] || 0) + +n); if (!c[k]) delete c[k]; st.put('mocks', m); return true; } return false;
}
export const leave = h => { if (!h.startsWith('edit-')) { F = null; fid = null; } };
