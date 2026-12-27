// くわしく聞く: 1問ずつ答えて計画を細かくする画面と、その結果の時間割・4週間のメニュー
import { $, esc, head, hm, md, ymd, toast } from './dom.js';
import * as st from '../core/store.js';
import * as au from '../core/auto.js';
import { APPS, APP } from '../core/apps.js';
import { detail, timetable } from '../core/plan.js';
const S = st.state, W = '日月火水木金土', WD = [1, 2, 3, 4, 5, 6, 0], q = () => au.ask(), subs = () => APPS.filter(a => S().set.on.includes(a.id)), cls = () => au.me().cls.length > 0, free = () => au.me().cls.length < 7;
const pick = (k, v, on, t, sub = '') => `<button class="chip" data-hq="${k}|${v}" aria-pressed="${!!on}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`, one = (k, L) => `<div class="chips">${L.map(([v, t, s]) => pick(k, v, String(q()[k]) === String(v), t, s)).join('')}</div>`;
const min = (k, t, ph) => `<label class="fd">${t}<input type="number" inputmode="numeric" min="0" max="900" step="5" data-hn="${k}" value="${q()[k] ?? ''}" placeholder="${ph}"></label>`, time = (k, t) => `<label class="fd">${t}<input type="time" data-ht="${k}" value="${q()[k] || ''}"></label>`;
const per = (k, L) => `<div class="hsb">${subs().map(a => `<div class="s-${a.id}"><b>${a.subj}</b><div class="chips">${L.map(([v, t]) => pick(`${k}.${a.id}`, v, q()[k]?.[a.id] === v, t)).join('')}</div></div>`).join('')}</div>`;
/** 質問 [見出し, なぜ聞くか, 欄] */
const ASK = () => [
  ['いま、1日にどれくらい勉強していますか', 'いまの量から少しずつ増やします。いきなり目標の時間にはしません。学校の授業は入れません。', `${cls() ? min('na', '授業や用事のある日(分)', '例：30') : ''}${free() ? min('nb', cls() ? 'ほかの日(分)' : '1日(分)', '例：60') : ''}`],
  ['何時から何時まで勉強できますか', '時刻のついた時間割を作ります。お昼の12時台と夜の19時台は、食事の時間として空けます。', `${cls() ? time('sa', '授業や用事のある日に始められる時刻') : ''}${free() ? time('sb', cls() ? 'ほかの日に始められる時刻' : '始められる時刻') : ''}${time('end', '終える時刻(寝る時間の少し前)')}`],
  ['部活・塾・バイトはありますか', 'その曜日は、始める時刻を後ろにずらし、時間も減らします。', `<div class="chips auc">${WD.map(d => pick('act', d, q().act?.includes(d), W[d])).join('')}${pick('act', 'no', q().act && !q().act.length, 'なし')}</div>${q().act?.length ? min('actm', 'その曜日に、それで使う時間(分)', '例：120') : ''}`],
  ['休みにしたい曜日はありますか', '休みを決めておくほうが、長く続けやすくなります。', `<div class="chips auc">${WD.map(d => pick('rest', d, q().rest === d, W[d])).join('')}${pick('rest', -1, q().rest === -1, '決めない')}</div>`],
  ['1回にどれくらい集中できますか', 'この長さで区切り、間に10分の休けいを入れます。', one('len', [[25, '25分'], [45, '45分'], [60, '60分'], [90, '90分']])],
  ['1日に何教科くらいやりたいですか', '', one('mix', [['few', '少なく、深く', '1〜2教科'], ['mid', 'ふつう', '3〜4教科'], ['many', '多く、少しずつ', '4〜5教科']])],
  ['頭がよく動くのはいつですか', '重い教科を、その時間に置きます。', one('best', [['am', '勉強の始めのほう'], ['pm', 'あとのほう']])],
  ['得意な教科と苦手な教科は', '苦手な教科の時間を増やします。', per('str', [[1, '得意'], [0, 'ふつう'], [-1, '苦手']])],
  ['それぞれ、どこまで進んでいますか', '終わっている段階は飛ばして、続きから単元を並べます。', per('prog', au.PROG.map((t, i) => [i, t]))],
  ['新しい単元を進める速さは', '1つの単元にかける時間の見積もりを変えます。', one('spd', [['slow', 'じっくり', '時間を多めに'], ['mid', 'ふつう'], ['fast', '速い', '時間を短めに']])],
  ['困っていることはありますか', 'いくつでも選べます。計画の組み方と、進め方の助言に使います。', `<div class="chips">${Object.entries(au.WORRY).map(([k, x]) => pick('worry', k, q().worry?.includes(k), x[0])).join('')}${pick('worry', 'no', q().worry && !q().worry.length, 'とくにない')}</div>`],
  ['学校の定期テストも大事にしますか', '推薦を考えているなら「大事にする」がおすすめです。計画の「予定」に入れたテストの10日前から、範囲の勉強を入れます。', one('test', [[1, '大事にする'], [0, '受験勉強を優先する']])],
  ['ほかに伝えておきたいこと', '「Claudeと立てる」の相談の文に入ります。自動の計画には使いません。', `<textarea data-hw rows="4" maxlength="300" placeholder="例：水曜は習い事で疲れやすい。古文だけ極端に苦手。" aria-label="伝えておきたいこと">${esc(q().wish || '')}</textarea>`],
];
/** 質問の欄だけを出す(全体計画の「より詳細」で使う)。i は ASK の順番 */
export const partHTML = i => { const [t, why, html] = ASK()[i]; return `<section><h2>${t}</h2>${why ? `<p class="lead">${why}</p>` : ''}${html}</section>`; };
let at = 0;
export function page(main) {
  const L = ASK(), n = L.length; at = Math.max(0, Math.min(n, at));
  if (at === n) {
    const A = au.answers(), b = au.build(), miss = b.need.length; main.innerHTML = head('くわしく聞く', '答えはいつでも変えられます', true) + `<div class="wrap set hear"><section><h2>答えのまとめ</h2>${A.length ? `<dl class="aut">${A.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '<p class="empty">まだ答えがありません。</p>'}<button class="btn sm" data-hgo="0">はじめから見直す</button></section>
    <section class="alb">${miss ? '<p>計画を組むには、あと志望校・いまの学校・いまの学力が必要です。</p><a class="btn pri" href="#auto">つづきを入れる</a>' : `<p>週に${hm(b.week * 60)}の計画になります。</p><button class="btn pri" data-hset>${au.active() ? 'この答えで組み直す' : 'この答えで計画を組む'}</button>`}</section></div>`; return;
  }
  const [t, why, html] = L[at];
  main.innerHTML = head('くわしく聞く', `${at + 1} / ${n}　わからない質問は飛ばせます`, true) + `<div class="wrap set hear"><div class="hbar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${at + 1}" aria-label="質問の進み"><i style="width:${(at + 1) / n * 100}%"></i></div><section><h2>${t}</h2>${why ? `<p class="lead">${why}</p>` : ''}${html}</section><div class="row">${at ? `<button class="btn" data-hgo="${at - 1}">前へ</button>` : ''}<button class="btn pri" data-hgo="${at + 1}">${at === n - 1 ? 'まとめを見る' : '次へ'}</button></div>${au.answers().length && at < n - 1 ? `<p><button class="lk2" data-hgo="${n}">まとめへ進む</button></p>` : ''}</div>`;
}
let day = 0;
export function menu(main) {
  if (!au.active()) { main.innerHTML = head('くわしい計画', '', true) + '<div class="wrap"><section class="call"><h2>まだ計画がありません</h2><p>「学力からプラン」で計画を組むと、時間割と4週間のメニューが出ます。</p><a class="btn pri" href="#auto">学力からプランへ</a></section></div>'; return; }
  const D = detail(4), W7 = D.days.slice(0, 7); day = Math.min(day, W7.length - 1); const x = W7[day], T = timetable(x), timed = T.out.some(y => y.from !== null), d0 = st.today(), wk = [0, 1, 2, 3].map(i => [st.addDays(d0, i * 7), st.addDays(d0, i * 7 + 6)]), nt = D.subs.filter(y => y.end);
  main.innerHTML = head('くわしい計画', `${md(d0)}から4週間`, true) + `<div class="wrap set menu"><section><h2>時間割</h2><div class="chips h7">${W7.map((y, i) => `<button class="chip" data-hday="${i}" aria-pressed="${i === day}">${i ? W[st.at(y.d).getDay()] : 'きょう'}<small>${st.at(y.d).getDate()}</small></button>`).join('')}</div>
    ${T.out.length ? `<ol class="htt">${T.out.map(y => `<li class="s-${y.id}"><time>${timed ? `${au.clockOf(y.from)}<small>〜${au.clockOf(y.to)}</small>` : `${y.min}分`}</time>${y.go ? `<a href="#a-${y.id}-${y.go}">` : '<div>'}<b>${esc(y.name)}</b><span>${APP[y.id].subj}${timed ? `　${y.min}分` : ''}${y.k === 'mis' ? '　落とした単元' : y.cont ? '　つづき' : ''}</span>${y.go ? '</a>' : '</div>'}</li>`).join('')}</ol>${T.over >= 15 ? `<p class="lead">時間内に入らない分が${T.over}分あります。終える時刻か、使える時間を見直してください。</p>` : ''}` : `<p class="empty">${x.off ? 'おやすみの日です。' : 'この日は勉強の予定がありません。'}</p>`}${timed || !T.out.length ? '' : '<p class="lead"><a href="#hear">くわしく聞く</a>で始められる時刻を答えると、時刻が入ります。</p>'}</section>
  <section><h2>4週間のメニュー</h2>${wk.map(([a, b], i) => { const L = D.subs.map(y => [y.id, D.days.filter(z => z.d >= a && z.d <= b).flatMap(z => z.items.filter(j => j.id === y.id)), y.done.filter(z => z.d >= a && z.d <= b)]).filter(y => y[1].length); return `<details class="fo"${i ? '' : ' open'}><summary>${i ? `${i + 1}週目` : 'きょうから7日'}<small>${md(a).replace(/\(.+/, '')}〜${md(b).replace(/\(.+/, '')}</small></summary>${L.length ? `<ul class="aup">${L.map(([id, I, dn]) => { const now = [...new Set(I.flatMap(j => j.parts.filter(p => ['unit', 'mis'].includes(p.k)).map(p => p.name)))].filter(z => !dn.some(e => e.u.name === z)); return `<li class="s-${id}"><div><b>${APP[id].subj}</b><em>${hm(I.reduce((t, j) => t + j.min, 0) * 60)}</em></div><p>${dn.map(e => esc(e.u.name)).join('、') || (now.length ? '' : '復習と演習')}</p>${now.length ? `<small>とりかかる: ${now.map(esc).join('、')}</small>` : ''}</li>`; }).join('')}</ul>` : '<p class="empty">予定がありません。</p>'}</details>`; }).join('')}<p class="lead">終える予定の単元です。手をつけた教科は、復習に時間の${Math.round(au.revOf() * 100)}%を先に取ります。進んだ分だけ、毎日自動で並べ直します。</p></section>
  ${nt.length ? `<section><h2>単元を1周する見こみ</h2><ol class="auk">${nt.map(y => { const late = S().set.exam && y.end > S().set.exam; return `<li><b>${APP[y.id].subj}</b><span>4週間のあとに残り${y.rest}単元</span><em>${late ? '本番に間に合わない計算' : y.rest ? ymd(y.end).replace(/\d+日$/, 'ごろ') : '4週間で終わる'}</em></li>`; }).join('')}</ol><p class="lead">いまの時間のまま進めた場合の計算です。時間はこのあと増えるので、実際は早まることがあります。間に合わない教科は、全部の単元をやらず、志望校に出る分野からしぼってください。</p></section>` : ''}
  <div class="row"><a class="btn" href="#hear">質問の答えを変える</a><a class="btn" href="#auto">学力からプラン</a></div><p class="lead">単元にかかる時間は、Astrolabeの見積もりです。</p></div>`;
}
const togg = (L, v) => L.includes(v) ? L.filter(x => x !== v) : [...L, v];
export async function click(d, t, h, go) {
  if (d.hgo) { at = +d.hgo; page($('#main')); scrollTo(0, 0); return 'keep'; }
  if (d.hday) { day = +d.hday; return true; }
  if (d.hset !== undefined) { if (au.start()) { toast('この答えで組みました'); at = 0; day = 0; go('menu'); } return 'keep'; }
  if (!d.hq) return false; const [k, v] = d.hq.split('|');
  if (k.includes('.')) { const [a, b] = k.split('.'), o = { ...q()[a] }; if (o[b] === +v) delete o[b]; else o[b] = +v; au.setAsk({ [a]: o }); }
  else if (k === 'act') au.setAsk({ act: v === 'no' ? [] : togg(q().act || [], +v) }); else if (k === 'worry') au.setAsk({ worry: v === 'no' ? [] : togg(q().worry || [], v) });
  else au.setAsk({ [k]: ['rest', 'len', 'test'].includes(k) ? +v : v }); return true;
}
export function change(e) {
  const d = e.target.dataset, v = e.target.value;
  if (d.hn) { au.setAsk({ [d.hn]: v === '' ? null : Math.max(0, Math.min(900, Math.round(+v || 0))) }); return 'keep'; }
  if (d.ht) { au.setAsk({ [d.ht]: v }); return 'keep'; } if (d.hw !== undefined) { au.setAsk({ wish: v.trim().slice(0, 300) }); return 'keep'; } return false;
}
