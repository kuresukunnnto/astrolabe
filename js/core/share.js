// 全アプリ共通の設定(志望校・本番の日・共通テストの日・科目)。
// Astrolabe が書くのはこの1つの保存場所だけ。各アプリは開いたときに自分で読み、自分の計画に写す(各アプリの js/core/share.js)。
// ここから各アプリの記録には書かない。形を変えるときは、6つのアプリの読む側も直す
import { state, today, onSave } from './store.js';
import { APPS, read } from './apps.js';
import { weights, ctOf } from './plan.js';
const KEY = 'astrolabe-share-v1'; // 公開したあとは変えない
export const load = () => { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j && j.v === 1 ? j : null; } catch { return null; } };
const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
/** いまの Astrolabe の設定から作る、共通の設定 */
export function build(s = state()) {
  const x = s.set, g = s.goals[0], w = weights(today(), s), all = sum(w), m = x.mins.map(n => +n || 0), wd = (m[1] + m[2] + m[3] + m[4] + m[5]) / 5, hol = (m[0] + m[6]) / 2, ct = ctOf(x);
  return { v: 1, on: [...x.on], exam: x.exam, ct, goals: s.goals.slice(0, 6).map(y => ({ name: y.name, date: y.date || '', tg: y.tg || '' })), subs: { hist: [...x.subs.hist], sci: [...x.subs.sci] },
    // 下の2つは、計画がまだないアプリが最初の計画を作るときだけ使う
    ess: g ? Object.fromEntries(APPS.map(a => [a.id, sum(g.ct) > 0 && +g.ni?.[a.id] > 0])) : {}, min: Object.fromEntries(APPS.map(a => [a.id, all ? [Math.round(wd * w[a.id] / all), Math.round(hol * w[a.id] / all)] : [0, 0]])) };
}
/** 反映しなおすかを決める部分。時間や配分が変わっただけでは、各アプリの計画に手を入れない */
const core = j => JSON.stringify([j.on, j.exam, j.ct, j.goals, j.subs]);
/** 共通の設定を書く。force がなければ、一度「設定する」を押したあとだけ */
export function publish(force) {
  const old = load(); if (!old && !force && !state().set.share) return false; const n = build(); if (!n.exam) return false;
  const same = old && core(old) === core(n) && !force; n.t = same ? old.t : Math.max(Date.now(), (old?.t || 0) + 1);
  const txt = JSON.stringify(n); if (old && JSON.stringify(old) === txt) return false; try { localStorage.setItem(KEY, txt); return !same; } catch { return false; }
}
export const clear = () => { try { localStorage.removeItem(KEY); } catch { /* 保存が使えない環境 */ } };
onSave(() => publish());
/** そのアプリの計画に入る試験日。共通テストだけで使う教科は、共通テストの日 */
export const dateFor = (id, j = load()) => !j ? '' : ['sci', 'info'].includes(id) && j.ct ? j.ct : j.exam;
/** そのアプリに反映できているか [状態, ことば]。ok 済み / wait 次に開いたとき / own アプリの中で変えた / no 反映しない */
export function status(id, j = load()) {
  if (!j) return ['none', 'まだ設定していません']; if (!j.on.includes(id)) return ['no', '使わない教科なので、設定しません'];
  const d = dateFor(id, j), r = read(id), p = r?.plan; if (d <= today()) return ['no', '試験日を過ぎています'];
  if (id === 'math' && p?.cfg?.goal === 'hs') return ['no', '高校受験の計画があるので、変えません'];
  if (['hist', 'sci'].includes(id) && !p && !j.subs[id].length) return ['no', '受ける科目を選ぶと、計画を作れます'];
  if ((p ? p.sh || 0 : r?.settings?.sh?.t || 0) < j.t) return ['wait', '次に開いたときに変わります']; if (!p) return ['own', 'アプリの中で計画を消しています'];
  return (p.date || p.cfg?.exam) === d ? ['ok', '設定ずみ'] : ['own', 'アプリの中で別の日に変えています'];
}
