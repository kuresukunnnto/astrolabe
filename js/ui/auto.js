// 学力からプラン: いまの偏差値・学校の形・使える時間を入れて、志望校との差から計画を組む画面
import { esc, head, hm, ymd, toast } from './dom.js';
import * as st from '../core/store.js';
import * as au from '../core/auto.js';
import { APPS } from '../core/apps.js';
import { legs, weights } from '../core/plan.js';
import { BANDS, SRC, LEVEL_YEAR } from '../data/level.js';
const S = st.state, W = ['日', '月', '火', '水', '木', '金', '土'], WD = [1, 2, 3, 4, 5, 6, 0], cut = d => ymd(d).replace(/\d+日$/, '');
const chip = (k, v, on, t) => `<button class="chip" data-${k}="${v}" aria-pressed="${on}">${t}</button>`;
const num = (k, v, ph = '', x = '') => `<input type="number" inputmode="decimal" min="20" max="90" step="0.1" data-${k} value="${v || ''}" placeholder="${ph}"${x}>`;
function goalHTML() {
  const G = S().goals, g = G[0], t = au.target(g); if (!g) return '<p class="empty">先に、受ける年と志望校を決めます。</p><a class="btn pri" href="#all">志望校と日程を設定する</a>';
  return `<p><small>第1志望</small><br><b class="agn">${esc(g.name)}</b>${S().set.exam ? `<br>本番 ${ymd(S().set.exam)}` : ''}</p>${S().set.exam ? '' : '<p class="empty">受ける年がまだ決まっていません。</p>'}<a class="btn sm" href="#all">志望校や受ける年を変える</a>
    ${bandHTML()}`;
}
/** 志望校の難しさ */
export function bandHTML() {
  const g = S().goals[0], t = au.target(g), a = au.autoTarget(g), mine = t && ['self', 'pick'].includes(t.by); if (!g) return '';
  return `<h3>目標の偏差値</h3><label class="fd">${!t ? '自分で決める' : mine ? '自分で決めた数字' : '自動で入れた数字(直せます)'}${num('audev', t?.dev, '例：62.5')}</label>${mine && a ? `<button class="btn sm" data-auback>自動の${a.dev}にもどす</button>` : ''}<h3>難しさの帯</h3><div class="chips">${BANDS.map(([n], i) => chip('auband', i, t && t.by !== 'self' && t.band === i, n)).join('')}</div>
    <p class="lead">${!t ? 'この志望校の偏差値は、自動では入りません。近い帯を選ぶか、数字を入れてください。' : mine ? '自分で決めた目標です。' : `${t.by === 'uni' ? '学部がわからないので、この大学でいちばん多い帯を入れています。学部まで入れると、より合います。' : ''}河合塾の${LEVEL_YEAR}年度入試の予想(2026年10〜11月時点)を5きざみに丸め、帯のいちばん上の数字を入れています。学科や方式でちがいます。`}くわしい数字は<a href="${SRC}" target="_blank" rel="noopener">河合塾の一覧</a>で確かめられます。</p>`;
}
const SRC_N = { hs: '高校の偏差値', mock: '模試の偏差値', jm: '模試の点数', none: '入れずに始める' };
/** 中学生: 高校受験の模試の点数 */
function jmHTML(m, n) {
  const f = (k, x, t, ph = '') => `<label><small>${t}</small><input type="number" inputmode="decimal" min="0" max="999" step="any" data-jm="${k}|${x}" value="${m.jm.r?.[k]?.[x] ?? ''}" placeholder="${ph}" aria-label="${au.JM[k]}の${t}"></label>`;
  return `<p>いちばん新しい模試の成績表を見ながら入れてください。偏差値が書いてあれば、それだけでも計算できます。</p><div class="jms">${Object.keys(au.JM).map(k => `<div class="s-${k}"><b>${au.JM[k]}</b>${f(k, 's', '得点')}${f(k, 'm', '満点', '100')}${f(k, 'a', '平均点')}${f(k, 'd', '偏差値')}</div>`).join('')}</div><label class="fd">5教科の偏差値(あれば)<input type="number" inputmode="decimal" min="20" max="90" step="0.1" data-jmall value="${m.jm.all || ''}" placeholder="例：56"></label>${n?.by === 'jm' ? `<p>大学受験の模試なら、いまは<b>${n.dev}前後</b>と見て計算します。</p>` : ''}<p class="lead">平均点がないときは55%とみなすので、ずれが大きくなります。高校受験と大学受験の偏差値は受ける人の集まりがちがい、決まった換算もありません。高校に入って模試を受けたら、「模試」に入れ直してください。</p>`;
}
export function nowHTML() {
  const m = au.me(), n = au.now(), K = au.SRCS[m.kind] || ['mock', 'hs'], src = K.includes(m.src) ? m.src : K[0], hs = src === 'hs', chu = m.kind === 'chu';
  return `${n?.by === 'mock' ? `<p>「模試」に入れた成績から、いまの偏差値は<b>${n.dev}</b>です。新しい成績を入れると、自動で変わります。</p><a class="btn sm" href="#edit-new">模試の成績を足す</a>` : ''}
    <div class="chips">${K.map(k => chip('ausrc', k, src === k, k === 'hs' && chu ? '行く予定の高校の偏差値' : SRC_N[k])).join('')}</div>
    ${src === 'none' ? '<p>偏差値は入れなくて大丈夫です。土台の単元から始めて、解いた結果や模試の成績が入るたびに、計画を直していきます。</p><p class="lead">先の範囲まで終わっている教科があれば、「どこまで進んでいますか」で答えると、その続きから始まります。差の計算には、測るまでの仮の数字(42.5)を使います。</p>' : src === 'jm' ? jmHTML(m, n) : hs ? `<label class="fd">${chu ? '行く予定の高校' : '通っている高校、または行く予定の高校'}の偏差値${num('auhs', m.hs, '例：58')}</label><h3>学校の中での位置</h3><div class="chips">${[[1, '上のほう'], [0, '真ん中くらい'], [-1, '下のほう']].map(([v, t]) => chip('aupos', v, m.pos === v, t)).join('')}</div>
      <p class="lead">${n?.by === 'hs' ? `大学受験の模試なら、<b>${n.dev}前後</b>と見て計算します。` : ''}高校の偏差値と大学受験の偏差値は、受ける人の集まりがちがうので、同じ数字ではくらべられません。大学受験では、ふつう低く出ます。前後5くらいはずれる推定なので、模試を受けたら入れ直してください。</p>${['tei', 'tsu', 'kou'].includes(m.kind) ? '<p class="lead">定時制・通信制などでは、学校の偏差値がいまの学力と合わないことがあります。1回でも模試を受けていれば、そちらがおすすめです。</p>' : ''}`
    : `<label class="fd">全体(3教科や5教科)の偏差値${num('auall', m.all, '例：52.5')}</label><h3>教科ごと(わかるものだけ)</h3><div class="aus">${APPS.filter(a => S().set.on.includes(a.id)).map(a => `<label class="s-${a.id}"><b>${a.subj}</b><input type="number" inputmode="decimal" min="20" max="90" step="0.1" data-ausub="${a.id}" value="${m.sub[a.id] || ''}" aria-label="${a.subj}の偏差値"></label>`).join('')}</div>
      <p class="lead">志望校の目安は、河合塾の全統模試に合わせた数字です。進研模試は高めに出やすいなど、模試によって物差しがちがい、決まった換算はありません。ほかの模試なら、その成績表にある志望校の判定の偏差値を「目標の偏差値」に入れると、正しくくらべられます。</p>`}`;
}
const rowMin = p => `<ol class="auw">${WD.map(d => `<li${au.me().cls.includes(d) ? ' class="c"' : ''}><b>${W[d]}</b><span>${p.mins[d]}<small>分</small></span></li>`).join('')}</ol>`;
const SAY = ['いまの力を落とさずに、過去問や二次の形に時間を回せます。', '毎日続ければ届く見こみのある差です。英語と数学を切らさないのが大事です。', '休む週が続くと足りなくなります。模試のたびに差を見直しましょう。', '1年で大きく伸ばす計画です。使える時間を増やすか、科目をしぼることも考えてください。', 'この期間で伸ばすには、かなり大きな差です。受ける年、科目の少ない方式、ほかの志望校も並べて考えるのをおすすめします。'];
function planHTML(p) {
  const m = au.me(), w = weights(), on = au.active(), L = legs().filter(x => x.to >= st.today()), A = APPS.filter(a => S().set.on.includes(a.id)), others = S().goals.slice(1).map(g => [g, au.target(g)]).filter(x => x[1]), lo = Math.min(p.n.dev, p.t.dev) - 5, hi = Math.max(p.n.dev, p.t.dev) + 5, pos = v => (v - lo) / (hi - lo) * 100;
  return `<div class="aug" role="img" aria-label="いま${p.n.dev}、目標${p.t.dev}"><i style="left:${pos(Math.min(p.n.dev, p.t.dev))}%;right:${100 - pos(Math.max(p.n.dev, p.t.dev))}%"></i><u style="left:${pos(p.n.dev)}%"></u><u class="t" style="left:${pos(p.t.dev)}%"></u></div><div class="aun"><div><small>いま${p.n.by === 'none' ? '(仮)' : p.n.rough ? '(推定)' : ''}</small><b>${p.n.dev}</b></div><div><small>${p.gap > 0 ? '差' : '余裕'}</small><b>${Math.abs(p.gap)}</b></div><div><small>目標</small><b>${p.t.dev}</b></div></div>
    <h3>${au.HARD[p.hard]}</h3><p>${p.gap > 0 && p.left >= 365 ? `本番まで${p.left}日。1年に${p.pace}ずつ上げる計算です。` : `本番まで${p.left}日。`}${SAY[p.hard]}</p>${others.length ? `<p class="lead">${others.map(([g, t]) => { const d = Math.round((t.dev - p.n.dev) * 10) / 10; return `${esc(g.name)}: ${d > 0 ? `差${d}` : '届いています'}`; }).join('　')}</p>` : ''}
    <h3>1日の時間</h3>${rowMin(p)}${p.goal.some((v, d) => v > p.mins[d]) ? `<p>いまの勉強時間から少しずつ増やして、最後は${p.goal[1] === p.goal[0] ? `1日${p.goal[0]}分` : `月曜${p.goal[1]}分・日曜${p.goal[0]}分`}まで上げます。</p>` : ''}<p class="lead">週に${hm(p.week * 60)}、使える時間の${p.full}%です。本番が近づくと、自動で増えていきます。${m.hand && on ? 'いまは、設定で自分で変えた時間を使っています。' : ''}</p>
    <h3>教科の進め方</h3><ul class="aup">${A.map(a => { const [v, why] = au.adj(a.id), lv = au.levelOf(a.id, p.n); return `<li class="s-${a.id}"><div><b>${a.subj}</b><em>${au.LV[lv]}</em></div><p>${au.HOW[a.id][lv]}</p>${v ? `<small>${v > 0 ? '時間を増やす' : '時間を減らす'}: ${why}</small>` : ''}</li>`; }).join('')}</ul>${on ? `<p class="lead">いまの配分は ${A.filter(a => w[a.id]).map(a => `${a.subj}${w[a.id]}`).join('・')} です。</p>` : ''}
    <h3>時期ごとの目標</h3><ol class="auk">${L.map(x => `<li><span>${cut(x.to)}まで</span><b>${esc(x.name)}</b><em>${au.aim(x.to) ? `偏差値 ${au.aim(x.to)}` : '保つ'}</em></li>`).join('')}</ol>
    <h3>${au.FORM[m.kind][0].replace('の高校', '')}の進め方</h3><dl class="aut">${au.TIPS[m.kind].map(([h, t]) => `<div><dt>${h}</dt><dd>${t}</dd></div>`).join('')}${(au.ask().worry || []).map(k => `<div><dt>${au.WORRY[k][0]}</dt><dd>${au.WORRY[k][1]}</dd></div>`).join('')}</dl>${m.kind === 'kou' ? '<a class="btn sm" href="https://www.mext.go.jp/a_menu/koutou/shiken/" target="_blank" rel="noopener">文部科学省の高卒認定の案内</a>' : ''}
    <div class="row"><button class="btn pri" data-austart>${on ? 'この内容で組み直す' : 'この計画を使う'}</button>${on ? '<button class="btn" data-austop>自動をやめる</button>' : ''}${on ? '<a class="btn" href="#menu">時間割と4週間のメニュー</a>' : '<a class="btn" href="#plan">今週の計画を見る</a>'}</div><p class="lead">${on ? '自動で組んでいます。模試の成績、志望校、日程が変わると、計画も変わります。' : '押すと、1日の時間と教科の配分がこの計画に変わります。前の設定には、いつでも戻せます。'}時間や配分の決め方はAstrolabeの目安で、合格を約束するものではありません。</p>`;
}
const NEED = { goal: '志望校', exam: '受ける年', kind: 'いまの学校', now: 'いまの偏差値', target: '志望校の難しさ' };
export function page(main) {
  const m = au.me(), p = au.build(), f = au.FORM[m.kind];
  main.innerHTML = head('学力からプラン', '志望校との差から、計画を自動で組む', true) + `<div class="wrap set auto">
  <section><h2>志望校</h2>${goalHTML()}</section>
  <section><h2>いまの学校</h2><div class="chips">${Object.entries(au.FORM).map(([k, x]) => chip('aukind', k, m.kind === k, x[0])).join('')}</div>${f ? `<p class="lead">${f[1]}形で組みます。</p>` : ''}</section>
  <section><h2>いまの学力</h2>${nowHTML()}</section>
  ${f ? `<section><h2>使える時間の上限</h2><h3>${m.kind === 'tsu' ? '登校する曜日' : m.kind === 'sotsu' || m.kind === 'kou' ? '予備校や仕事などがある曜日' : '授業のある曜日'}</h3><div class="chips auc">${WD.map(d => chip('aucls', d, m.cls.includes(d), W[d])).join('')}</div><div class="two"><label class="fd">その日に使える分<input type="number" inputmode="numeric" min="0" max="900" step="10" data-aucap="a" value="${m.a}"></label><label class="fd">ほかの日に使える分<input type="number" inputmode="numeric" min="0" max="900" step="10" data-aucap="b" value="${m.b}"></label></div>${m.kind === 'tsu' ? `<label class="fd">学校のレポートにかかる分(1週間)<input type="number" inputmode="numeric" min="0" max="3000" step="10" data-aucap="rep" value="${m.rep}"></label>` : ''}<p class="lead">学校や仕事、睡眠をのぞいて、いちばん使えるときの分です。最初から全部は使わず、時期と差に合わせて割合を決めます。</p></section>` : ''}
  <section class="call"><h2>くわしく聞く</h2><p>始められる時刻、部活や塾、得意と苦手、困っていることなどを1問ずつ聞きます。答えた分だけ、時間割と4週間のメニューまで細かく決まります。</p><a class="btn pri" href="#hear">${au.answers().length ? `答えを見直す(${au.answers().length}件)` : '質問に答える'}</a></section>
  <section class="alb"><h2>あなたの計画</h2>${p.need.length ? `<p class="empty">${p.need.map(k => NEED[k]).join('・')}を入れると、ここに計画が出ます。</p>` : planHTML(p)}</section></div>`;
}
const dv = v => { const x = Math.round(+v * 10) / 10; return !v ? 0 : x >= 20 && x <= 90 ? x : null; };
export async function click(d) {
  if (d.aukind) { au.setKind(d.aukind); return true; } if (d.ausrc) { au.setMe({ src: d.ausrc }); return true; } if (d.aupos) { au.setMe({ pos: +d.aupos }); return true; }
  if (d.auback !== undefined) { const g = S().goals[0]; if (g) st.put('goals', { ...g, band: null, dev: 0 }); return true; }
  if (d.auband) { const g = S().goals[0]; if (g) st.put('goals', { ...g, band: +d.auband, dev: 0 }); return true; }
  if (d.aucls) { const c = au.me().cls, x = +d.aucls; au.setMe({ cls: c.includes(x) ? c.filter(y => y !== x) : [...c, x] }); return true; }
  if (d.austart !== undefined) { if (au.start()) toast('この計画で組みました'); return true; }
  if (d.austop !== undefined) { au.stop(); toast('前の時間と配分にもどしました'); return true; } return false;
}
export function change(e) {
  const d = e.target.dataset, v = e.target.value; if (d.aucap) { au.setMe({ [d.aucap]: Math.max(0, Math.min(d.aucap === 'rep' ? 3000 : 900, Math.round(+v || 0))) }); return true; }
  if (d.jm || d.jmall !== undefined) {
    const x = v === '' ? '' : +v, jm = { ...au.me().jm, r: { ...au.me().jm.r } }; if (d.jmall !== undefined || d.jm.endsWith('|d')) { if (dv(v) === null) { toast('偏差値は20から90で入れてください'); return true; } }
    if (d.jmall !== undefined) jm.all = x; else { const [k, f] = d.jm.split('|'), y = { ...jm.r[k], [f]: x === '' ? '' : Math.max(0, Math.min(999, x)) }; if (f !== 'd' && +y.s > (+y.m || 100)) { toast('得点が満点をこえています'); return true; } if (f !== 'd' && +y.a > (+y.m || 100)) { toast('平均点が満点をこえています'); return true; } jm.r[k] = y; }
    au.setMe({ jm, src: 'jm', mt: st.today() }); return true;
  }
  if (![d.audev, d.auhs, d.auall, d.ausub].some(x => x !== undefined)) return false; const x = dv(v); if (x === null) { toast('偏差値は20から90で入れてください'); return true; }
  if (d.audev !== undefined) { const g = S().goals[0]; if (g) st.put('goals', { ...g, dev: x, band: null }); } else if (d.auhs !== undefined) au.setMe({ hs: x, mt: st.today() }); else if (d.auall !== undefined) au.setMe({ all: x, mt: st.today() }); else { const sub = { ...au.me().sub }; if (x) sub[d.ausub] = x; else delete sub[d.ausub]; au.setMe({ sub, mt: st.today() }); } return true;
}
