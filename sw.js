/* オフライン対応：必要なファイルを最初にまとめて端末に保存する。このアプリの古い版だけを、新しい版を保存したときに消す */
const CACHE="astrolabe-v1";
/* アプリが動くのに必要なファイル。js/ を増やしたら足す(tests/core.test.mjs が抜けを調べる) */
const APP=["./","css/app.css","js/app.js","js/core/apps.js","js/core/auto.js","js/core/claude.js","js/core/kit.js","js/core/link.js","js/core/master.js","js/core/plan.js","js/core/score.js","js/core/share.js","js/core/store.js","js/core/univ.js","js/data/books.js","js/data/catalog.js","js/data/level.js","js/data/more.js","js/data/links.js","js/data/univ.js","js/ui/all.js","js/ui/auto.js","js/ui/chart.js","js/ui/claude.js","js/ui/deep.js","js/ui/disc.js","js/ui/dom.js","js/ui/frame.js","js/ui/goal.js","js/ui/hear.js","js/ui/install.js","js/ui/kit.js","js/ui/link.js","js/ui/mock.js","js/ui/plan.js","js/ui/stats.js","js/ui/update.js","js/ui/whole.js","icons/astrolabe-192.png","icons/astrolabe.svg","manifest.webmanifest"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("astrolabe-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
async function save(c,req,res){
  await c.put(req,res);const u=new URL(req.url||req,location.href);
  for(const k of await c.keys()){const v=new URL(k.url);if(v.pathname===u.pathname&&v.search!==u.search)await c.delete(k);}
}
/* 版番号のないファイルは、毎回新しいかを確かめる。公開側の「10分間は確かめない」という指定のまま渡すと、開き直しても画面が古い部品を使い続けることがある */
function fresh(res){if(res.status!==200||res.type!=="basic")return res;const h=new Headers(res.headers);h.set("Cache-Control","no-cache");return new Response(res.body,{status:200,headers:h});}
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){   // 書体は変わらないので、保存したものを使う(ほかの自作アプリと共用)
    e.respondWith(caches.open("moreira-fonts").then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);c.put(r,n.clone());return n;}));return;}
  if(u.origin!==location.origin||u.searchParams.has("check"))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    if(r.mode==="navigate"){                       // ページ本体は新しい版を優先、つながらないときは保存分
      try{const res=await fetch(r,{cache:"no-cache"});if(res.ok)e.waitUntil(save(c,u.origin+u.pathname,res.clone()));return res;}
      catch(err){const h=await c.match(u.origin+u.pathname);if(h)return h;throw err;}
    }
    const hit=await c.match(r);if(hit&&u.search)return hit;   // 版番号つきは中身が変わらないので保存分だけで足りる
    try{const res=await fetch(r,u.search?{}:{cache:"no-cache"});if(res.ok)e.waitUntil(save(c,r,res.clone()));return u.search?res:fresh(res);}
    catch(err){if(hit)return hit;throw err;}
  })());
});
