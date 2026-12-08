// Kovex Music Service Worker v8
// v8での変更: HTMLドキュメントはネットワーク優先に変更しました。
// 旧版(v7)は全リクエストをキャッシュ優先で返していたため、同じオリジンの
// 他ページ(fighter-fight.html等)の旧版がキャッシュに固定され続けていました。
// 音楽プレイヤーのオフライン起動(アプリシェルのキャッシュ)は従来どおり維持します。
// 曲データはIndexedDB保存であり、このSWのキャッシュとは無関係です。
const C='kovex-music-v8';
const A=['./music-player.html','./music-manifest.webmanifest','./icon-192.png','./icon-512.png','./favicon.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(A)).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function isHtml(req){
  if(req.mode==='navigate')return true;
  const a=req.headers.get('accept')||'';
  if(a.indexOf('text/html')!==-1)return true;
  try{const p=new URL(req.url).pathname;return p.endsWith('.html')||p.endsWith('/');}catch(_){return false;}
}
function isMusicPage(url){
  try{return new URL(url).pathname.endsWith('music-player.html');}catch(_){return false;}
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(isHtml(e.request)){
    // HTMLはネットワーク優先。取得成功時は音楽プレイヤーのページだけキャッシュを更新し、
    // それ以外のページ(fighter-fight.htmlを含む)はキャッシュへ保存しません。
    // ネットワーク失敗時のみキャッシュへフォールバックします。
    e.respondWith(fetch(e.request).then(res=>{
      if(res&&res.ok&&isMusicPage(e.request.url)){const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));}
      return res;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
    return;
  }
  // 静的アセット(アイコン・CSS・JS等)は従来どおりキャッシュ優先＋ランタイムキャッシュ。
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));return res}).catch(()=>caches.match('./music-player.html'))));
});
