// 新しい版が公開されたかを調べて、切りかえる。版は公開するたびに、下の VER と version.json をそろえて上げる
import { $, toast } from './dom.js';
export const VER = '2026.12.28b';
/** アプリを中で開いている途中や、入力の途中は、勝手に開き直さない */
const busy = () => /^#(a-|edit|setup|all|auto|hear|whole|deep|goal|stats|book|ev|note|past|apply|focus|m-|links|course|claude)/.test(location.hash) || !!$('dialog[open]');
let last = 0;
function bar(html) { let b = $('#upd'); if (!b) { b = document.createElement('div'); b.id = 'upd'; b.setAttribute('role', 'status'); document.body.append(b); } b.innerHTML = html; }
const latest = async () => (await (await fetch('version.json?check=' + Date.now(), { cache: 'no-store' })).json()).v;
/** 開き直しても変わらないときに、くり返さないようにする */
const once = v => { try { if (sessionStorage.getItem('astro-upd') === v) return false; sessionStorage.setItem('astro-upd', v); return true; } catch { return false; } };
/** manual: 設定のボタンから。最新のときも知らせる */
export async function check(manual) {
  if (!manual && Date.now() - last < 60000) return; last = Date.now();
  let v; try { v = await latest(); } catch { if (manual) toast('調べられませんでした。電波のある所で試してください'); return; }
  if (v === VER) { if (manual) toast('最新の版です'); return; }
  if (manual || (!busy() && once(v))) { location.reload(); return; }
  bar('<span>新しい版があります。</span><button class="btn" data-upd>更新する</button>');
}
export function watch() {
  document.addEventListener('click', e => { if (e.target.closest('[data-upd]')) location.reload(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); addEventListener('online', () => check()); check();
}
