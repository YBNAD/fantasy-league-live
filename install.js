// Putting the league on a phone's home screen. Only offered on the real address, never on preview copies.
(()=>{const box=document.getElementById('install'),card=document.getElementById('how'),ua=navigator.userAgent;let ask=null;
const ours=/\.github\.io$|^localhost$/.test(location.hostname),app=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(ours&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),phone=ios||/Android/.test(ua);
if(!ours||app||!phone)return;
const inside=/FBAN|FBAV|Instagram|Snapchat|; wv\)/.test(ua);
const steps=inside?['Open this page in '+(ios?'Safari':'Chrome')+' first. Look for a menu button with "Open in browser".','Then press Install again.']:ios?['Press the Share button (a square with an arrow pointing up). You may need to press the three dots first.','Scroll down and press Add to Home Screen.','Press Add.']:['Press your browser\'s menu button (three dots or three lines).','Press Install app or Add to Home screen.','Press Install or Add.'];
box.innerHTML='<div class="who"><span>Put the league on your phone as an app.</span><button class="fill">Install</button></div>';let done=false;const show=()=>{box.hidden=done||!/^#?(home)?$/.test(location.hash)};show();addEventListener('hashchange',show);
card.innerHTML='<div class="ctop"><h2 id="howh">Install the app</h2><button>Close</button></div><ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p class="m">Then open it from your home screen and sign in there.</p>';
card.querySelector('button').onclick=()=>card.close();card.onclick=e=>{if(e.target==card)card.close()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});
addEventListener('appinstalled',()=>{done=true;show()});
box.querySelector('button').onclick=async()=>{if(!ask)return card.showModal();const a=ask;ask=null;a.prompt();const r=await a.userChoice;if(r.outcome=='accepted'){done=true;show()}}})();
