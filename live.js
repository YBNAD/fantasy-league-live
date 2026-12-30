// Live screen. Reads the public NFL scoreboard feed every 30 seconds while games are on.
(()=>{
const $=i=>document.getElementById(i),el=$('v-live'),f=n=>n.toFixed(2),Q=['','1st','2nd','3rd','4th'],esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TC={Ari:'#97233f',Atl:'#a71930',Bal:'#3b2a86',Buf:'#0b4ea2',Car:'#0085ca',Chi:'#1b2f57',Cin:'#d9480f',Cle:'#5a2d0c',Dal:'#1c3f7c',Den:'#d9480f',Det:'#0076b6',GB:'#24513f',Hou:'#12304a',Ind:'#0b3d86',Jax:'#006778',KC:'#c8102e',LAC:'#0073b7',LAR:'#0a3f9c',LV:'#55595e',Mia:'#008e97',Min:'#4f2683',NE:'#16305c',NO:'#8a7440',NYG:'#1c3f94',NYJ:'#125740',Phi:'#04525a',Pit:'#8a6a00',SF:'#aa0000',Sea:'#1d3a5f',TB:'#b00a1a',Ten:'#3b7dbf',Was:'#5a1414'};
const API='https://site.api.espn.com/apis/site/v2/sports/football/nfl/',WEEK=+new URLSearchParams(location.search).get('week')||17,EVERY=30000;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let me=0;try{me=+localStorage.getItem('league-live-team')}catch{}if(!TEAMS[me])me=0;
let opp=0,G={},EV=[],prev={},chg={},queue=[],show=null,open='',timer=0,raf=0,bant=0,qt=0,run=0,err=false,at=0;
const N=i=>esc(TEAMS[i][0]),starters=t=>LINEUPS[t].filter(p=>p[0]!='BN'&&p[0]!='IR'),ids=()=>[...starters(me),...starters(opp)].map(p=>p[1]);
const foe=()=>{const g=MATCHUPS.find(g=>g[0]==WEEK&&(g[1]==me||g[2]==me));if(g)return g[1]==me?g[2]:g[1];return +Object.keys(TEAMS).find(i=>i!=me&&!MATCHUPS.some(g=>g[0]==WEEK&&(g[1]==i||g[2]==i)))||+Object.keys(TEAMS).find(i=>i!=me)};
const gameOf=t=>EV.find(e=>e.home==t||e.away==t);
/* one player's points and stat line, matched by id and then by name */
function got(i){const p=PLAYERS[i],e=gameOf(p[1]),g=e&&G[e.id];if(!g)return null;let k=p[2]=='DEF'?i:p[3];if(p[2]!='DEF'&&!(k in g.pts))k=Object.keys(g.who||{}).find(x=>g.who[x].t==p[1]&&Score.norm(g.who[x].n)==Score.norm(p[0]));return k&&k in g.pts?{p:g.pts[k],s:g.stat[k]}:{p:0,s:''}}
const pts=i=>got(i)?.p||0;
/* perspective: x is 0-120 along the field, d is 0 (far side) to 1 (near side) */
const X=(x,d)=>60+(x-60)*(.8+.2*d),Y=d=>17+d*43,pt=(x,d)=>`${X(x,d).toFixed(2)} ${Y(d).toFixed(2)}`;
const quad=(a,b,fill,x='')=>`<path d="M${pt(a,0)}L${pt(b,0)}L${pt(b,1)}L${pt(a,1)}Z" fill="${fill}" ${x}/>`,line=(a,x='')=>`<path d="M${pt(a,0)}L${pt(a,1)}" ${x}/>`;
const post=x=>{const h=X(x,.5),y=Y(.5);return`<path d="M${h} ${y}V${y-7}M${h-1.6} ${y-15}V${y-8.2}L${h+1.6} ${y-5.8}V${y-12.6}" fill="none" stroke="#ffe27a" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round"/>`};

function shell(){
 const lights=[14,40,80,106].map(x=>`<circle cx="${x}" cy="4" r="17" fill="url(#lg)"/><path d="M${x-3} 3.4H${x+3}" stroke="#fff" stroke-width="1.1" stroke-dasharray="1 .45"/>`).join('');
 const crowd=Array.from({length:150},(_,i)=>`<circle cx="${(i*37.7)%120}" cy="${9+(i*13.3)%6.5}" r=".32" fill="#fff" fill-opacity="${.08+(i*7%5)*.05}"/>`).join('');

 el.innerHTML=`<p id="st"><i></i><span></span></p><div class="vsr"><div><span id="la">${N(me)}</span><b class="big" id="sa"></b></div><div><span id="lb">${N(opp)}</span><b class="big" id="sb"></b></div></div><p id="lead"></p>
<div class="stage"><div class="bug"><span id="t0"></span><span id="t1"></span><span id="ck"></span></div>
<svg id="fld" viewBox="0 0 120 63" role="img" aria-label="Football field showing the ball"><defs><radialGradient id="lg"><stop offset="0" stop-color="#dcebff" stop-opacity=".5"/><stop offset="1" stop-color="#dcebff" stop-opacity="0"/></radialGradient><linearGradient id="sh" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
${crowd}${lights}${quad(-3,123,'#0e2a18')}${Array.from({length:10},(_,i)=>quad(10+i*10,20+i*10,i%2?'#1c6b38':'#227a42')).join('')}
<g id="ez"></g>${quad(0,120,'url(#sh)')}
<g stroke="#fff" fill="none"><path d="M${pt(0,0)}L${pt(120,0)}L${pt(120,1)}L${pt(0,1)}Z" stroke-width=".6"/>${Array.from({length:19},(_,i)=>line(15+i*5,`stroke-opacity="${i%2?.75:.35}" stroke-width=".28"`)).join('')}${line(10,'stroke-width=".55"')}${line(110,'stroke-width=".55"')}${Array.from({length:99},(_,i)=>[.36,.64].map(d=>`M${pt(11+i,d-.012)}L${pt(11+i,d+.012)}`).join('')).join('').replace(/^/,'<path stroke-width=".18" stroke-opacity=".6" d="')}"/></g>
<g fill="#fff" fill-opacity=".85" font-family="Barlow Condensed" font-weight="700" text-anchor="middle">${[10,20,30,40,50,40,30,20,10].map((t,i)=>`<text x="${X(20+i*10,.9)}" y="${Y(.9)}" font-size="5">${t}</text>`).join('')}</g>
<g id="mk"></g>${post(0)}${post(120)}<g id="air"><path id="arc" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.4 1.1" stroke-linecap="round"/><ellipse id="shd" rx="2.4" ry=".9" fill="#000" fill-opacity=".5"/><g id="ball"><path d="M-3.3 0Q0 -3.9 3.3 0Q0 3.9 -3.3 0Z" fill="#a8562a" stroke="#fff" stroke-width=".45"/><path d="M-1.3 -.3H1.3M-.8 -.9V.3M0 -.9V.3M.8 -.9V.3" stroke="#fff" stroke-width=".35"/></g></g></svg>
<div id="ban" hidden></div></div><div id="last" aria-live="polite"></div><div id="face"></div>
<p class="m" style="margin-top:14px">Tap a player for stats. Points are unofficial until the week is final. Lineups are set in the league app.</p>`}
const time=d=>d.toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'});
const when=i=>{const e=gameOf(PLAYERS[i][1]);return!e?'No game':e.state=='pre'?time(e.date):e.state=='post'?'Final':e.detail};
function field(g,p,move){cancelAnimationFrame(raf);const col=t=>TC[t]||'#333';
 const ez=(a,t,r)=>quad(a,a+10,col(t))+`<text transform="translate(${X(a+5,.5)+(r<0?1.9:-1.9)} ${Y(.5)}) rotate(${r})" font-family="Barlow Condensed" font-weight="700" font-size="7.5" letter-spacing=".6" text-anchor="middle" fill="#fff">${t.toUpperCase()}</text>`;
 $('ez').innerHTML=ez(0,g.home,-90)+ez(110,g.away,90);
 const bug=(i,t,s)=>{$(i).innerHTML=`<b>${esc(t.toUpperCase())}</b> ${s}`;$(i).style.background=col(t)};
 bug('t0',g.away,p?p.as:g.as);bug('t1',g.home,p?p.hs:g.hs);$('ck').textContent=!p?(g.date?time(g.date):g.detail||''):g.state=='post'?'Final':`${Q[p.q]||'OT'} ${p.ck}${p.next?'  '+p.next:''}`;
 $('mk').innerHTML='';const on=p&&p.a!=null&&p.off&&p.a>=0&&p.a<=100;$('air').style.display=on?'':'none';if(!on)return;
 /* 0 is the home goal line, 100 the away goal line */
 const dir=p.off==g.home?1:-1,a=10+p.a,t=p.txt,fg=/field goal is/i.test(t),kick=/field goal is good/i.test(t),pass=/ pass /.test(t)&&!/incomplete|INTERCEPTED|sacked/i.test(t),punt=/ punts | kicks /.test(t),td=/touchdown/i.test(t)&&!/NULLIFIED|No Play/i.test(t);
 let b=fg?(kick?(dir>0?120:0):a+dir*20):punt?(p.b!=null?10+p.b:a):a+dir*p.y;if(td&&!punt&&!/INTERCEPTED|FUMBLES/.test(t))b=dir>0?114:6;b=Math.max(2,Math.min(kick?120:118,b));
 const fd=a+dir*p.dist,h=fg||punt?19:pass?Math.min(16,3+Math.abs(b-a)*.35):0;
 $('mk').innerHTML=(b!=a&&!fg&&!punt?quad(Math.min(a,b),Math.max(a,b),'#fff','fill-opacity=".13"'):'')+line(a,'stroke="#7cc0ff" stroke-width=".8"')+(p.down&&!punt&&!fg&&fd>10&&fd<110?line(fd,'stroke="#ffe14d" stroke-width=".9" stroke-dasharray="2.4 1.1"'):'');
 const at=k=>[X(a+(b-a)*k,.5),Y(.5),4*h*k*(1-k)+(kick?9*k:0)],P=[];for(let k=0;k<=1.001;k+=.05){const[x,y,z]=at(k);P.push(`${x.toFixed(2)} ${(y-z).toFixed(2)}`)}
 $('arc').setAttribute('d','M'+P.join('L'));
 const put=k=>{const[x,y,z]=at(k),[x2,y2,z2]=at(Math.min(1,k+.02)),[x1,y1,z1]=at(Math.max(0,k-.02)),ang=Math.atan2((y2-z2)-(y1-z1),x2-x1)*180/Math.PI;$('ball').setAttribute('transform',`translate(${x} ${y-z-1.2}) rotate(${b==a?0:dir<0?ang-180:ang})`);$('shd').setAttribute('cx',x);$('shd').setAttribute('cy',y+.4)};
 if(!move||calm())return put(1);let t0=0;const step=t=>{t0||=t;const k=Math.min(1,(t-t0)/850);put(1-(1-k)**2);if(k<1)raf=requestAnimationFrame(step)};put(0);raf=requestAnimationFrame(step)}
const mine=p=>ids().filter(i=>{const x=PLAYERS[i];return x[2]!='DEF'&&(x[1]==p.off||x[1]==p.def)&&Score.short(x[0]).test(p.txt)});
const tidy=t=>{const i=t.lastIndexOf('REVERSED.');if(i>=0)t=t.slice(i+9);return t.replace(/^\s*(\([^)]*\)\s*)+/,'').replace(/[\w.' -]+ reported in as eligible\.\s*/g,'').replace(/, Center-.*?(?=\.( |$))/g,'').replace(/\s*[\[(][^\])]*[\])]/g,'').replace(/\s+\./g,'.').trim()};
function paint(move){if(!$('sa'))return;const A=starters(me),B=starters(opp),tot=l=>l.reduce((n,p)=>n+pts(p[1]),0),a=tot(A),b=tot(B),mygames=EV.filter(e=>ids().some(i=>[e.home,e.away].includes(PLAYERS[i][1]))),liveN=mygames.filter(e=>e.state=='in').length,left=mygames.filter(e=>e.state!='post').length;
 for(const[k,v]of[['sa',a],['sb',b]]){const x=$(k),s=f(v);if(x.textContent!=s){const was=x.textContent;x.textContent=s;x.classList.remove('pop');if(was){void x.offsetWidth;x.classList.add('pop')}}}
 const d=Math.abs(a-b);$('lead').innerHTML=!mygames.length||mygames.every(e=>e.state=='pre')?`Week ${WEEK} matchup`:d<.005?'Tied':`${a>b?'You':N(opp)} ${left?(a>b?'lead':'leads'):'won'} by <b>${f(d)}</b>`;
 const nx=mygames.filter(e=>e.state=='pre').sort((x,y)=>x.date-y.date)[0],s=$('st');s.className=liveN&&!err?'live':'';
 s.lastElementChild.innerHTML=err?(at?'Can\'t reach the live scores. Trying again.':'The live scores didn\'t load. Trying again.'):!at?'Loading live scores...':liveN?`<b>Live</b>, updated ${new Date(at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'})}`:nx?`Next kickoff ${time(nx.date)}`:'All games are final';
 $('face').innerHTML=['QB','RB','WR','TE','Flex','K','DEF'].flatMap(s=>{const x=A.filter(p=>p[0]==s),y=B.filter(p=>p[0]==s);return Array.from({length:Math.max(x.length,y.length)},(_,i)=>[s,x[i],y[i]])}).map(([s,x,y])=>{const px=x?pts(x[1]):0,py=y?pts(y[1]):0,sd=(p,v,o,r)=>{if(!p)return`<span class="fc ${r}"><span>Empty</span><b>-</b></span>`;const e=gameOf(PLAYERS[p[1]][1]);return`<button class="fc ${r} ${chg[p[1]]?'on':''} ${v>o?'up':''}" data-i="${p[1]}" aria-expanded="${open==p[1]}"><span>${esc(nick(p[1]))}<small>${esc(when(p[1]))}</small></span><b>${e&&e.state!='pre'?f(v):'-'}</b></button>`};
  const o=[x,y].find(p=>p&&p[1]==open),g=o&&got(o[1]);return`<div class="fr">${sd(x,px,py,'')}<i>${s}</i>${sd(y,py,px,'rt')}${o?`<p class="ln"><b>${esc(PLAYERS[o[1]][0])}</b>, ${PLAYERS[o[1]][1]} ${PLAYERS[o[1]][2]}. ${esc(g?.s||(gameOf(PLAYERS[o[1]][1])?.state=='pre'?'Hasn\'t played yet':'No stats yet'))}</p>`:''}</div>`}).join('');
 const g=show&&G[show.g],p=show?.p;
 if(!g){const e=nx||mygames[0];if(e)field(e,null);$('last').innerHTML=e?`<div class="txt"><b>${esc(e.away)} at ${esc(e.home)}</b><br>${e.state=='pre'?'Kickoff '+time(e.date):''}</div>`:'';return}
 field(g,p,move);const bn=$('ban'),td=/touchdown/i.test(p.txt)&&!/NULLIFIED|No Play/i.test(p.txt);clearTimeout(bant);bn.hidden=!(td&&move);if(!bn.hidden){bant=setTimeout(()=>bn.hidden=true,1500);bn.textContent='Touchdown';bn.style.background=TC[p.off]||'#333'}
 const names=mine(p),my=new Set(A.map(p=>p[1]));$('last').innerHTML=`<div class="txt">${esc(tidy(p.txt))}</div><div class="chg">${names.filter(i=>!chg[i]).map(i=>`<span class="tag ${my.has(i)?'fill':''}">${esc(nick(i))}, ${my.has(i)?'yours':'theirs'}</span>`).join('')}${Object.keys(chg).map(i=>`<span class="tag ${my.has(i)?'fill':''}">${chg[i]>0?'+':''}${f(chg[i])} ${esc(nick(i))}</span>`).join('')}</div>`}
const nick=i=>{const p=PLAYERS[i],w=p[0].split(' ');return p[2]=='DEF'||w.length<2?p[0]:w[0][0]+'. '+w.slice(1).join(' ')};
/* ---- the feed ---- */
const grab=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(API+u,{signal:c.signal});if(!r.ok)throw r.status;return await r.json()}finally{clearTimeout(t)}};
function step(){clearTimeout(qt);if(!queue.length)return;show=queue.shift();paint(true);if(queue.length)qt=setTimeout(step,3200)}
async function tick(){clearTimeout(timer);if(!me||document.hidden)return;const r=++run;let next=EVERY;
 try{const sb=await grab(`scoreboard?seasontype=2&week=${WEEK}&dates=2026`);if(r!=run)return;
  EV=(sb.events||[]).map(e=>{const c=e.competitions[0],s=k=>c.competitors.find(x=>x.homeAway==k)||{team:{abbreviation:'TBD'}},st=c.status||e.status;return{id:e.id,date:new Date(e.date),state:st.type.state,detail:st.type.shortDetail||'',home:Score.team(s('home').team.abbreviation),away:Score.team(s('away').team.abbreviation),hs:+s('home').score||0,as:+s('away').score||0,lp:c.situation?.lastPlay?.id||''}});
  const need=EV.filter(e=>e.state!='pre'&&ids().some(i=>[e.home,e.away].includes(PLAYERS[i][1]))&&!(G[e.id]&&(G[e.id].state=='post'||(e.state=='in'&&e.lp&&G[e.id].lp==e.lp&&Date.now()-G[e.id].got<90000))));
  let miss=0;const fresh=[];
  for(let i=0;i<need.length;i+=4){await Promise.all(need.slice(i,i+4).map(async e=>{try{const g=Score.read(await grab('summary?event='+e.id));if(r!=run)return;const old=G[e.id];g.lp=e.lp;g.got=Date.now();g.detail=e.detail;
    if(old){const seen=new Set(old.plays.map(p=>p.id));g.plays.filter(p=>!seen.has(p.id)&&p.txt).forEach(p=>fresh.push({g:e.id,p}))}G[e.id]=g}catch{miss++}}));if(r!=run)return}
  if(miss&&miss==need.length)throw 'games';
  for(const g of Object.values(G))g.plays.forEach(p=>p.def=p.off==g.home?g.away:g.home);
  err=false;const first=!at;at=Date.now();chg={};
  for(const i of ids()){const v=pts(i),e=gameOf(PLAYERS[i][1]);if(!first&&e&&G[e.id]&&prev[i]!=null&&Math.abs(v-prev[i])>.004)chg[i]=v-prev[i];if(e&&G[e.id])prev[i]=v}
  if(!fresh.length&&(first||!show)){const L=[];for(const id in G)for(const p of G[id].plays)if(p.txt&&p.down&&mine(p).length)L.push({g:id,p,w:p.wall});L.sort((x,y)=>x.w<y.w?-1:1);const live=L.filter(x=>G[x.g].state=='in');show=(live.length?live:L).at(-1)||null;queue=[];paint(first)}
  else if(fresh.length){fresh.sort((x,y)=>x.p.wall<y.p.wall?-1:1);const good=fresh.filter(x=>mine(x.p).length);queue=(good.length?good:fresh.slice(-1)).slice(-8);step()}else paint();
  const soon=EV.filter(e=>e.state=='pre').map(e=>e.date-Date.now()).sort((a,b)=>a-b)[0];if(!EV.some(e=>e.state=='in'))next=soon==null?1800000:soon<900000?60000:Math.min(1800000,soon-600000)}
 catch(x){if(r!=run)return;err=true;paint()}
 timer=setTimeout(tick,next)}
/* ---- pages ---- */
function start(){clearTimeout(timer);clearTimeout(qt);run++;prev={};chg={};queue=[];show=null;open='';at=0;$('switch').hidden=!me;
 if(!me){el.innerHTML=`<h2 style="margin-top:14px">Which team is yours?</h2><div class="choose">${Object.keys(TEAMS).sort((a,b)=>TEAMS[a][1]-TEAMS[b][1]).map(i=>`<button data-t="${i}">${N(i)}</button>`).join('')}</div>`;return}
 opp=foe();shell();paint();tick()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-t]'),i=e.target.closest('[data-i]');if(t){me=+t.dataset.t;try{localStorage.setItem('league-live-team',me)}catch{}scrollTo(0,0);start()}else if(i){open=open==i.dataset.i?'':i.dataset.i;paint()}});
$('switch').onclick=()=>{me=0;scrollTo(0,0);start()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
start()})();
