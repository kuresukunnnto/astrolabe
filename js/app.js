// Astrolabe: 全教科の入口。画面の切りかえとホーム
import { $, $$, esc, icon, head, toast, ask, hm, clock, md, copy, saveFile, setTab } from './ui/dom.js';
import * as st from './core/store.js';
import * as ap from './core/apps.js';
import { tasks, events, legNow } from './core/plan.js';
import { dueNotes } from './core/kit.js';
import { nextLinks, course } from './core/link.js';
import { disc } from './ui/disc.js';
import { installHTML, promptInstall, onInstallChange, standalone } from './ui/install.js';
import * as plan from './ui/plan.js'; import * as mock from './ui/mock.js'; import * as goal from './ui/goal.js';
import * as all from './ui/all.js';
import * as auto from './ui/auto.js'; import * as hear from './ui/hear.js'; import * as whole from './ui/whole.js'; import * as deep from './ui/deep.js'; import { refresh, active } from './core/auto.js';
import * as share from './core/share.js'; import * as stats from './ui/stats.js'; import * as kit from './ui/kit.js'; import * as link from './ui/link.js'; import * as claude from './ui/claude.js'; import * as frame from './ui/frame.js'; import * as update from './ui/update.js';
const main = $('#main'), nav = $('#nav'), S = st.state;
export const go = h => { if (location.hash === '#' + h) route(); else location.hash = '#' + h; };
const theme = () => { const t = S().set.theme; if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };

/* ---------- ホーム ---------- */
function taskRow(x) {
  if (x.type === 'book') return `<li class="s-${x.id}${x.done ? ' ok' : ''}"><button class="tk" data-bkto="${x.b.id}|${x.q.to}"${x.done ? ' disabled' : ''} aria-label="${esc(x.b.name)}の今日の分を終わりにする">${icon('check')}</button><div class="tb1"><p class="th"><b>${esc(x.b.name)}</b><span>${x.b.done} / ${x.b.total}${esc(x.b.unit)}</span></p><p class="tn">${x.done ? 'きょうの分は終わりました' : `${x.q.to}${esc(x.b.unit)}まで(きょうは${x.q.n}${esc(x.b.unit)})`}</p></div></li>`;
  const m = Math.floor(x.sec / 60); return `<li class="s-${x.id}${x.done ? ' ok' : ''}"><button class="tk" data-chk="${x.key}" aria-pressed="${x.done}" aria-label="${ap.APP[x.id].subj}を終わりにする">${icon('check')}</button><div class="tb1"><p class="th"><b>${ap.APP[x.id].subj}</b><span>${m ? `${m} / ` : ''}${x.min}分</span></p><div class="mt"><i style="width:${Math.min(100, x.sec / x.min / .6)}%"></i></div><div class="stp">${x.steps.map((s, i) => s.go ? `<a href="#a-${x.id}-${s.go}"${i ? '' : ' class="f"'}><b>${esc(s.name)}</b><span>${esc(s.note)}</span></a>` : `<p><b>${esc(s.name)}</b><span>${esc(s.note)}</span></p>`).join('')}</div></div><button class="ib tm" data-tstart="${x.id}" aria-label="${ap.APP[x.id].subj}の紙の勉強を計る">${icon('clock')}</button></li>`;
}
function home() {
  const s = S(), d = st.today(), T = tasks(), E = events().filter(e => e.date >= d && !(e.auto && e.date === s.set.exam)).slice(0, 3), nt = dueNotes().length, miss = s.ev.filter(e => e.kind === 'mock' && e.date < d && st.between(e.date, d) < 40 && !s.mocks.some(m => m.ev === e.id)), leg = legNow(), W = ap.weakAll(5), tot = ap.totalOf(d), n = ap.APPS.reduce((a, x) => a + ap.dayOf(x.id, d).n, 0), left = s.mocks.reduce((a, m) => a + (m.todo || []).filter(x => !x.done).length, 0), any = ap.APPS.some(a => ap.read(a.id)) || Object.keys(s.log).length, old = any && (!s.saved || Date.now() - s.saved > 30 * st.DAY) && s.set.start && st.between(s.set.start, d) > 14;
  const str = ap.streak(), dn = T.list.filter(x => x.done).length, N = nextLinks(2);
  main.innerHTML = `<div class="hero home"><div class="wrap"><div class="brand"><b><span class="wm">Astrolabe</span></b><a class="ib" href="#search" aria-label="単元をさがす">${icon('search')}</a><a class="ib" href="#setup" aria-label="設定">${icon('gear')}</a></div>
  <div class="hg"><div class="dw">${disc()}</div><div class="hs"><p class="leg">${leg ? 'いまの区間' : 'ようこそ'}</p><h1>${leg ? esc(leg.name) : '6つの星を、1つの空に'}</h1><p>${leg ? leg.aim : '本番の日と使える時間を決めると、今週の割りふりと、きょうの課題が出ます。'}</p>${leg ? `<dl class="hn"><div><dt>きょう</dt><dd>${hm(tot)}</dd></div><div><dt>解いた数</dt><dd>${n}問</dd></div><div><dt>連続</dt><dd>${str}日</dd></div></dl>` : '<a class="btn lt" href="#all">志望校と日程を決める</a>'}</div></div></div></div>
  <div class="wrap hm">${whole.noteHTML()}${miss.length ? `<section class="note"><p><b>${esc(miss[0].name)}</b>の結果は出ましたか?</p><a class="btn sm" href="#edit-ev-${miss[0].id}">成績を入れる</a></section>` : ''}
  <div class="cols"><section class="today"><div class="sh"><h2>きょう</h2>${T.list.length ? `<p>${dn}/${T.list.length}</p>` : ''}</div>${claude.tagHTML(T.list.some(x => x.ai))}${T.off ? `<p class="empty">きょうはおやすみです。</p><button class="btn sm" data-off="${d}">やっぱり進める</button>` : T.list.length ? `<ul class="tasks">${T.list.map(taskRow).join('')}</ul>${link.startHTML()}${active() ? '<a class="btn sm" href="#menu">きょうの時間割</a>' : ''}<p class="lead">アプリの時間が予定の8割に届くと、自動で印がつきます。</p>` : '<p class="empty">きょうは予定がありません。</p>'}${nt && !T.off ? `<a class="nb" href="#note">${icon('pen')}<span>まちがいノートの見直し</span><b>${nt}件</b></a>` : ''}</section>
  <div><section><h2>これから</h2>${E.length ? `<ul class="evs">${E.map(e => plan.evRow(e, false)).join('')}</ul>` : '<p class="empty">模試や定期テストの日を入れると、ここに日数が出ます。</p>'}<div class="row"><button class="btn sm" data-evadd>${icon('plus')}予定</button><a class="btn sm" href="#edit-new">${icon('plus')}模試の成績</a></div>${left ? `<p class="lead"><a href="#mock" data-tab="mock|r">模試の解き直しが、あと${left}件</a>あります。</p>` : ''}</section>
  ${W.length ? `<section><h2>先に固めたい単元</h2><ul class="rows">${W.map(stats.weakRow).join('')}</ul></section>` : ''}${N.length ? `<section><h2>つながる単元</h2>${link.recHTML(N)}<p class="lead"><a href="#links">つながりの一覧</a></p></section>` : ''}</div></div>
  <section><h2>6つのアプリ</h2><ul class="apps">${ap.APPS.map(a => { const x = ap.summary(a.id), off = a.id === 'info' && !frame.infoReady(); return `<li class="s-${a.id}"><a href="#a-${a.id}"><i><img src="${frame.url(a.id)}icons/${ICON[a.id]}" alt="" width="52" height="52" loading="lazy" onerror="this.remove()"></i><div><b>${a.name}<small>${a.subj}</small></b><span>${off ? '公開の準備中' : a.note}</span><em>${off ? '' : x.has ? `定着 ${Math.round(x.m * 100)}%　${x.today.n ? `きょう${x.today.n}問　` : ''}${x.due ? `復習${x.due}件` : ''}` : 'まだ記録がありません'}</em></div></a></li>`; }).join('')}</ul></section>
  <section><h2>道具</h2>${claude.cardHTML()}${kit.toolsHTML()}</section>
  <section><div class="tools"><a href="#all">${icon('gear')}志望校と日程の一括設定</a><a href="#auto">${icon('spark')}学力からプラン</a><a href="#whole">${icon('cal')}全体計画</a><a href="#search">${icon('search')}単元をさがす</a><a href="#links">${icon('link')}つながる単元</a><a href="#data">${icon('save')}バックアップ</a>${standalone() ? '' : `<a href="#app">${icon('phone')}アプリに追加</a>`}<a href="#help">${icon('help')}使い方</a></div>${old ? '<p class="lead">しばらくバックアップを取っていません。<a href="#data">まとめて保存</a>しておくと安心です。</p>' : ''}</section></div>`;
}
const ICON = { math: 'lemma2-192.png', eng: 'folio-192.png', jpn: 'kotonoha-192.png', hist: 'chireki-192.png', sci: 'prism-192.png', info: 'cipher-192.png' };

/* ---------- さがす・バックアップ・使い方 ---------- */
const norm = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/\s/g, '');
let q = '';
function search() {
  main.innerHTML = head('さがす', '6つのアプリの全単元から', true) + `<div class="wrap"><input id="sq" class="sq" type="search" value="${esc(q)}" placeholder="ベクトル、産業革命、助動詞" aria-label="さがす言葉"><div id="sr"></div></div>`;
  const f = () => { q = $('#sq').value; const w = norm(q), L = w ? Object.values(ap.UNIT).filter(u => norm(u.name + u.era + (ap.LINES[u.app][u.line] || '')).includes(w)).slice(0, 60) : []; $('#sr').innerHTML = !w ? `<div class="chips">${['確率', '微分', '助動詞', '仮定法', '革命', '気候', '免疫', '酸化', 'プログラム'].map(x => `<button class="chip" data-q="${x}">${x}</button>`).join('')}</div>` : L.length ? `<ul class="rows">${L.map(u => { const m = ap.mastery(u); return `<li class="s-${u.app}"><a href="#a-${u.app}-u-${u.id}"><b>${esc(u.name)}</b><span>${ap.APP[u.app].subj}　${esc(ap.LINES[u.app][u.line] || '')}　${esc(u.era)}${m.tried ? `　定着${Math.round(m.m * 100)}%` : ''}</span></a></li>`; }).join('')}</ul>` : '<p class="empty">見つかりませんでした。短い言葉でさがすか、各アプリの「さがす」で本文まで調べてみてください。</p>'; };
  $('#sq').oninput = f; f(); if (!q) $('#sq').focus();
}
let pend = null;
function data() {
  const has = ap.APPS.filter(a => ap.read(a.id));
  main.innerHTML = head('バックアップ', '6つのアプリの記録を、1つのファイルに', true) + `<div class="wrap set"><section><h2>保存する</h2><p>Astrolabeの記録と、${has.length ? has.map(a => a.name).join('・') + 'の記録' : 'この端末にある各アプリの記録'}をまとめて保存します。</p><button class="btn pri" data-act="save">${icon('save')}まとめて保存する</button>${S().saved ? `<p class="lead">前回は${md(st.iso(new Date(S().saved)))}</p>` : ''}</section>
  <section><h2>読みこむ</h2><p>前に保存したファイルを選びます。</p><input type="file" id="bf" accept=".json,application/json" aria-label="バックアップのファイル"><div id="bres">${pend ? pendHTML() : ''}</div><p class="lead">Astrolabeの記録は、いまのものと合わせます。各アプリの記録は、この端末にまだ記録がないときだけ書きもどします。すでにあるアプリは、そのアプリ用のファイルを出すので、アプリの「記録」から読みこんでください。</p></section>
  <section><h2>消す</h2><p>Astrolabeの計画・模試・志望校の記録を消します。各アプリの学習記録は消えません。</p><button class="btn" data-act="wipe">${icon('trash')}Astrolabeの記録を消す</button></section></div>`;
  $('#bf').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (j?.app !== 'astrolabe') { toast('Astrolabeのファイルではないようです'); return; } st.restore(j.data); pend = { back: [], have: [], raw: {} }; for (const a of ap.APPS) { const r = j.apps?.[a.key]; if (typeof r !== 'string') continue; pend.raw[a.id] = r; try { pend[ap.restoreApp(a.id, r) ? 'back' : 'have'].push(a.id); } catch { pend.have.push(a.id); } } theme(); toast('読みこみました'); data(); } catch { toast('ファイルとして読めませんでした'); } };
}
const pendHTML = () => `<div class="note col"><p><b>読みこみました。</b></p>${pend.back.length ? `<p>${pend.back.map(i => ap.APP[i].full).join('・')}の記録を、この端末にもどしました。</p>` : ''}${pend.have.length ? `<p>次のアプリは、この端末に記録があるので書きかえていません。必要なら、ファイルを出してアプリの「記録」から合わせてください。</p><div class="row">${pend.have.map(i => `<button class="btn sm" data-exp="${i}">${ap.APP[i].name}用のファイル</button>`).join('')}</div>` : ''}</div>`;
function help() {
  main.innerHTML = head('使い方', '', true) + `<div class="wrap pr"><section><h2>星盤の見方</h2><p><b>外側の輪</b>は、計画を始めた日から本番までの道のりです。金色に光る部分が進んだ分で、針がきょうを指します。輪の切れこみは、時期の変わり目です。</p><p><b>6つの星</b>が教科です。まわりの輪は定着度、大きく光る星はきょう勉強した教科、赤い点は復習の時期が来たしるしです。押すと、そのアプリが中で開きます。</p><p>奥の細い線は、実物のアストロラーベと同じ描き方をした、北緯35度の空の座標です。ずれた輪は太陽の通り道で、時刻に合わせて回ります。</p></section>
  <section><h2>現実の模試とくらべる</h2><p>「模試」に成績表の数字を入れると、アプリで解いた共通テスト型・二次型の模試と並びます。アプリの点数は自動で入ります。</p></section>
  <section><h2>記録はどこにあるか</h2><p>全部、この端末のこのブラウザの中だけにあります。どこにも送りません。各アプリの学習記録は読むだけで、Astrolabeから書きかえることはありません(バックアップからもどすときだけ、記録がないアプリに書きます)。</p><p><b>一括設定</b>で決めた志望校と日程は、共通の置き場所に1つだけ保存します。各アプリは開いたときにそれを見て、自分の計画の試験日・名前・科目を合わせます。</p><p><b>iPhoneやiPadでは</b>、ホーム画面のアイコンごとに記録が分かれます。Astrolabeを追加したら、各アプリもAstrolabeの中で開くと、記録が1つにまとまります。</p></section>
  <section><h2>Claudeと計画を立てる</h2><p>計画の「Claudeと立てる」で、いまの成績や進み具合をまとめた相談の文を作ります。Claudeに貼って相談し、返事をまるごとコピーしてもどすと、毎日の課題に入ります。</p><p>Astrolabeが自動で何かを送ることはありません。送る内容は、送る前に全部見られます。</p></section>
  <section><h2>学力からプラン</h2><p>高校の偏差値か模試の偏差値と、学校の形(全日制・定時制・通信制など)を入れると、第1志望との差から、1日の時間、教科の配分、時期ごとの目標を決めます。「模試」に新しい成績を入れると、自動で組み直します。</p><p><b>くわしく聞く</b>に答えると、始める時刻、部活や塾、得意と苦手、困っていることに合わせて、1日の時間割と4週間のメニューまで出ます。</p></section>
  <section><h2>全体計画</h2><p>本番までの単元・模試・過去問を、月ごとに並べた計画です。「暫定」はいまの設定だけですぐ作り、「より詳細」は学力・時間・進み具合・持っている教材を聞いて、教材の範囲と週ごとの中身まで作ります。1回作ったあとは、模試・過去問・アプリの模試・ふだんの演習の結果が入るたびに、直す案が理由つきで出ます。取り入れるかは自分で選べます。自分で足す・動かす・消すこともできます。</p></section>
  <section><h2>アプリどうしのつながり</h2><p><b>順番に始める</b>を押すと、きょうの復習と課題を、教科をまたいで1つずつ進めます。下の帯の「次へ」で、次のアプリの、やる所がそのままひらきます。</p><p><b>つながる単元</b>は、産業革命と英語の長文のように、教科をこえて同じことを扱う単元の組です。アプリの中で単元をひらくと、上の帯の「つながり」から行けます。</p><p>模試の解き直しと、まちがいノートの問題は、アプリの単元と結べます。直すまで、きょうの課題に先に出ます。</p></section>
  <section><h2>道具について</h2><p><b>参考書ガイド</b>は、アプリと並べて使う市販の本の案内です。<b>まちがいノート</b>は、紙の問題を1・3・7・14・30・60日の間隔で出し直します。<b>過去問</b>、<b>出願と当日</b>、<b>集中タイマー</b>も、ホームの「道具」から開けます。</p></section>
  <section><h2>定着度の測り方</h2><p>数学・地歴公民・理科・情報は、基本と標準の問題の正答の具合から、英語と国語は、最後に正解した設問の割合から出します。各アプリの表示と同じ計算です。</p></section>
  <section><h2>得点の見こみについて</h2><p>志望校の見こみ点は、入れた得点率と配点をかけただけの目安です。合格の可能性を示すものではありません。判定は、模試の結果を見てください。</p></section><p class="lead">版 ${update.VER}　<button class="lk2" data-act="upd">新しい版を調べる</button></p></div>`;
}
const appPage = () => { main.innerHTML = head('ホーム画面に追加', 'アイコンから、すぐ星盤をひらく', true) + `<div class="wrap">${installHTML()}</div>`; };

/* ---------- 計っている時間 ---------- */
let tick = 0;
function timer() {
  let b = $('#timer'); const t = S().timer; clearInterval(tick); if (!t) { b?.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'timer'; document.body.append(b); }
  b.className = 's-' + t.s; b.hidden = prev === 'focus'; b.innerHTML = `<i class="dot"></i><span>${t.rest ? '休けい' : ap.APP[t.s]?.subj || ''}</span><b></b><button class="btn sm" data-act="tstop">止める</button>`; const f = () => { if (kit.tickFocus()) { clearInterval(tick); if (['focus', 'home', 'stats'].includes(prev) && !$('dialog[open]')) again(); else timer(); return; } const x = (Date.now() - t.t0) / 1000; $('b', b).textContent = clock(t.goal ? Math.max(0, Math.ceil(t.goal * 60 - x)) : x); }; clearInterval(tick); tick = setInterval(f, 1000); f();
}

/* ---------- ルーター ---------- */
let prev = '', hist = [];
const TAB = [[/^(plan|setup|all$|auto$|hear$|menu$|whole$|deep$|books|note|links|claude)/, 'plan'], [/^(mock|edit-|m-|past)/, 'mock'], [/^(goal|g-|apply)/, 'goal'], [/^(stats|focus)/, 'stats']], PAGES = { home, search, data, help, app: appPage, plan: () => plan.page(main), setup: () => plan.setup(main), all: () => all.page(main), auto: () => auto.page(main), hear: () => hear.page(main), menu: () => hear.menu(main), whole: () => whole.page(main), deep: () => deep.page(main), mock: () => mock.page(main), goal: () => goal.page(main), stats: () => stats.page(main), books: () => kit.books(main), note: () => kit.notes(main), past: () => kit.past(main), apply: () => kit.apply(main), focus: () => kit.focus(main), links: () => link.links(main), course: () => link.course(main), claude: () => claude.page(main) };
function route(keep) {
  refresh();
  const h = decodeURIComponent(location.hash.slice(1)) || 'home'; if (h !== prev) { if (prev) hist.push(prev); hist = hist.slice(-30); if (prev.startsWith('a-')) frame.leave(); mock.leave(h); if (prev === 'data') pend = null; } prev = h;
  const y = scrollY, i = h.indexOf('-'), a = i < 0 ? h : h.slice(0, i), r = i < 0 ? '' : h.slice(i + 1), framed = a === 'a' && r; document.body.classList.toggle('framed', !!framed); $$('a', nav).forEach(x => x.setAttribute('aria-current', x.hash === '#' + ((TAB.find(([e]) => e.test(h)) || [0, 'home'])[1]) ? 'page' : 'false'));
  if (framed) { const j = r.indexOf('-'), id = j < 0 ? r : r.slice(0, j), to = j < 0 ? '' : r.slice(j + 1); if (S().set.win === 'out' && !$('#fr') && !course() && (id !== 'info' || frame.infoReady())) { history.replaceState(null, '', '#home'); prev = 'home'; hist.pop(); window.open(frame.url(id, to), '_blank', 'noopener'); document.body.classList.remove('framed'); home(); return; } frame.open(main, id, to, go); return; }
  if (r && a === 'm') mock.detail(main, r, go); else if (r && a === 'edit') mock.edit(main, r); else if (r && a === 'g') goal.detail(main, r, go); else (PAGES[h] || home)(); timer(); scrollTo(0, keep === true ? y : 0);
}
const again = () => route(true);
addEventListener('hashchange', () => route());
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a,[data-tip]'); if (!t || t.closest('dialog')) return; const d = t.dataset;
  if (d.tip) { const p = $('.ht'); if (p) p.textContent = d.tip; return; } if (d.tab) { const [n, v] = d.tab.split('|'); setTab(n, v); }
  if (d.tb) { const [n, v] = d.tb.split('|'); setTab(n, v); route(); return; }
  if (d.act) { ({
    back: () => { const p = hist.pop(); go(p && !p.startsWith('a-') && p !== prev ? p : 'home'); hist.pop(); }, exit: () => go('home'), install: async () => { if (!await promptInstall()) appPage(); }, upd: () => update.check(true), tstop: () => { const rest = S().timer?.rest, s = st.stopTimer(); kit.unlock(); if (!rest) toast(s >= 30 ? `${hm(s)}を記録しました` : '30秒より短いので、記録しませんでした'); if (prev.startsWith('edit-')) timer(); else again(); },
    save: () => { saveFile(`astrolabe-${st.today()}.json`, JSON.stringify({ ...st.own(), apps: ap.rawApps() })); st.markSaved(); toast('保存しました'); again(); }, wipe: async () => { if (await ask('Astrolabeの計画・模試・志望校の記録を、すべて消しますか? 元には戻せません。', '消す')) { share.clear(); st.reset(); theme(); toast('消しました'); go('home'); } },
  }[d.act] || (() => {}))(); return; }
  if (d.chk) { st.toggleCheck(d.chk); return again(); } if (d.q) { q = d.q; return search(); } if (d.exp) return saveFile(`${d.exp}-${st.today()}.json`, ap.appFile(d.exp, pend.raw[d.exp]));
  for (const m of [plan, mock, goal, all, auto, hear, whole, deep, stats, kit, link, claude, frame]) { const r = await m.click(d, t, prev, go); if (r) { if (r !== 'keep') again(); return; } }
});
document.addEventListener('change', e => { for (const m of [plan, mock, goal, all, auto, hear, deep, stats]) { const r = m.change(e, prev); if (r) { theme(); if (r !== 'keep') again(); return; } } });
document.addEventListener('input', e => { plan.input(e); mock.input(e); goal.input(e, prev); claude.input(e); });
// ほかの画面でアプリを使ったあと、もどってきたら数字を新しくする
const fresh = () => { if (['home', 'stats', 'plan', 'mock', 'links', 'course', 'all'].includes(prev) && !$('dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) again(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { st.load(); fresh(); } });
let sv = 0; addEventListener('storage', e => { if (!e.key || prev.startsWith('a-')) return; if (e.key === 'astrolabe-v1') st.load(); clearTimeout(sv); sv = setTimeout(fresh, 600); });
onInstallChange(() => { if (prev === 'app') appPage(); });
theme(); route(); timer(); update.watch(); frame.probe().then(c => { if (c && prev === 'home') again(); });
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { /* オフライン機能なしで続行 */ });
