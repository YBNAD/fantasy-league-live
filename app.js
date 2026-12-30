{
const $=i=>document.getElementById(i),f=n=>n.toFixed(2),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const T=D.teams,ids=Object.keys(T).map(Number),NAMES={};ids.forEach(i=>NAMES[i]=T[i].n);
const N=i=>esc(NAMES[i]),P=i=>POOL[i];
const QUOTA={QB:1,RB:2,WR:2,TE:1,Flex:1,K:1,DEF:1,BN:4,IR:2},SLOTS=Object.keys(QUOTA),STARTS=SLOTS.slice(0,7);
const TAG={Q:'Questionable',D:'Doubtful',O:'Out',IR:'On IR','IR-R':'On IR, may return',NA:'Not active',PS:'Practice squad'};
const copy=x=>x.map(p=>[...p]),R={};ids.forEach(t=>R[t]=copy(START[t]));
const SCORES={};let order=[],all={},games=[];
let me=+get('league-team');if(!T[me])me=0;let view=me||1,week=17,open='',ctx=0,mode='',want='',shown=60,edit=false,undo=null,posf='';
const can=t=>Store.can(t);let db=null,ready=false,pending={},LOG=[],logged='';
/* ---- numbers ---- */
function calc(){
 games=D.games.map(g=>[...g]);D.final.forEach(g=>games.push([17,g.a,g.b,null,null,g.l]));
 games.forEach(g=>{const s=SCORES[g[0]]?.[g[1]+'-'+g[2]];if(s){g[3]=s[0];g[4]=s[1]}});
 ids.forEach(i=>{Object.assign(T[i],{w:0,l:0,t:0,pf:0,pa:0,s:''});all[i]={w:0,l:0}});
 const last={};
 for(let w=1;w<15;w++){const s=[];games.filter(g=>g[0]==w&&g[3]!=null).forEach(g=>{for(const[i,a,b]of[[g[1],g[3],g[4]],[g[2],g[4],g[3]]]){const t=T[i],k=a>b?'Won':a<b?'Lost':'Tied';t[a>b?'w':a<b?'l':'t']++;t.pf+=a;t.pa+=b;last[i]=last[i]?.[0]==k?[k,last[i][1]+1]:[k,1];s.push([i,a])}});
  s.forEach(a=>s.forEach(b=>{if(a[0]!=b[0]){if(a[1]>b[1])all[a[0]].w++;else if(a[1]<b[1])all[a[0]].l++}}))}
 order=[...ids].sort((a,b)=>T[b].w-T[a].w||T[b].t-T[a].t||T[b].pf-T[a].pf);order.forEach((i,k)=>{T[i].r=k+1;T[i].s=last[i].join(' ')})}
const rec=t=>`${t.w}-${t.l}${t.t?'-'+t.t:''}`,ord=n=>n+(['th','st','nd','rd'][n>3?0:n]);
const log=i=>games.filter(g=>(g[1]==i||g[2]==i)&&g[3]!=null).map(g=>g[1]==i?{w:g[0],o:g[2],a:g[3],b:g[4]}:{w:g[0],o:g[1],a:g[4],b:g[3]});
const how=(a,b)=>a>b?'Win':a<b?'Loss':'Tie',res=x=>`<span class="tag ${x.a>x.b?'fill':''}">${how(x.a,x.b)}</span>`;
const avg=i=>P(i)[4],expect=t=>R[t].filter(p=>p[0]!='BN'&&p[0]!='IR'&&!hurt(P(p[1])[6])).reduce((n,p)=>n+(avg(p[1])||0),0);
/* ---- saving ---- */
let fade;const say=(m,b)=>{clearTimeout(fade);if(/^(Saved|Undone)/.test(m))fade=setTimeout(()=>say(''),8000);$('status').textContent=m;if(b){const x=document.createElement('button');x.textContent='Undo';x.dataset.a='undo';x.style.marginLeft='12px';$('status').append(x)}};
async function save(col,id,val,note,entry){
 if(!db){say('Not saved. Sign in first.');return}
 const k=col+id;pending[k]=(pending[k]||0)+1;say('Saving...');
 try{await db.collection(col).doc(String(id)).set({...val,at:Date.now()});say(note||'Saved',!!undo);if(entry)record(entry)}catch(e){const mine=undo;undo=null;if(col=='rosters'&&mine&&mine[0]==id&&pack(R[id]).players.join()==mine[2]){R[id]=mine[1];draw()}say(e?.message=='locked'?'Not saved. That game already started.':e?.message=='taken'?'Not saved. Another team just got that player.':e?.message=='not yours'?'Not saved. That isn\'t your team.':'Not saved. Check your connection, then try again.')}
 pending[k]--}
function record(e){const at=Date.now();logged=at+'-'+Math.random().toString(36).slice(2,7);db.collection('moves').doc(logged).set({...e,at}).catch(()=>{})}
const pack=l=>({players:l.map(p=>p.join('|'))});
const unpack=a=>{if(!Array.isArray(a))return null;const l=a.map(x=>String(x).split('|'));return l.every(p=>p.length==2&&Object.hasOwn(QUOTA,p[0])&&Object.hasOwn(POOL,p[1]))?l:null};
function change(t,l,note,entry){logged='';undo=[t,copy(R[t]),pack(l).players.join()];R[t]=l;open=mode=want='';draw();save('rosters',t,pack(l),note,{t,...entry})}
/* ---- roster rules ---- */
const count=(l,s)=>l.filter(p=>p[0]==s).length,active=l=>l.filter(p=>p[0]!='IR').length;
const hurt=s=>['IR','IR-R','O','NA'].includes(s),starter=p=>p[0]!='BN'&&p[0]!='IR';
const fit=(s,i)=>s=='BN'||(s=='IR'?hurt(P(i)[6]):s=='Flex'?/^(RB|WR|TE)$/.test(P(i)[2]):P(i)[2]==s);
/* a player is locked from kickoff until the week ends */
const now=()=>Date.now()+(window.TEST_SHIFT||0),locked=i=>{const k=Date.parse(D.kick[P(i)[1]]||'');return k<=now()&&now()<Date.parse(D.lockEnd)};
const spot=s=>s=='BN'?'bench':s;
const owner=()=>{const o={};ids.forEach(t=>R[t].forEach(p=>o[p[1]]=t));return o};
function moves(l,id){const a=l.find(p=>p[1]==id),o=[];
 for(const b of l)if(b[0]!=a[0]&&!locked(b[1])&&fit(b[0],id)&&fit(a[0],b[1]))o.push(['swap',b[1],`Swap with ${P(b[1])[0]} (${spot(b[0])})`]);
 for(const s of SLOTS)if(s!=a[0]&&count(l,s)<QUOTA[s]&&fit(s,id)&&!(a[0]=='IR'&&active(l)>=13))o.push(['to',s,s=='BN'?'Move to the bench':`Move to ${s}${s=='IR'?'':' (empty spot)'}`]);
 return o}
function place(l,id,gone){const n=gone?l.filter(p=>p[1]!=gone[1]):copy(l);if(active(n)>=13)return null;
 const s=count(n,'BN')<4?'BN':gone&&starter(gone)&&fit(gone[0],id)?gone[0]:STARTS.find(s=>count(n,s)<QUOTA[s]&&fit(s,id));
 return s?[...n,[s,id]]:null}
/* ---- pieces ---- */
const line=(s,i,right)=>{const p=P(i);return`<div class="pl"><span class="m">${s}</span><div><button class="nm" data-a="stat" data-i="${i}">${p[0]}</button><span class="m">${p[1]} ${p[2]}${p[4]==null?'':`, ${p[4].toFixed(1)} a game`}</span> ${p[6]?`<span class="tag">${TAG[p[6]]}</span>`:''}</div>${right}</div>`};
const btn=(a,i,t,x='',l='')=>`<button data-a="${a}" data-i="${i}" ${x} ${l?`aria-label="${l}"`:''}>${t}</button>`;
const opt=(a,i,p,where)=>`<button class="opt" data-a="${a}" data-i="${i}"><span>${p[0]}<small class="m">${where}, ${p[1]} ${p[2]}${p[6]?', '+TAG[p[6]].toLowerCase():''}</small></span><b>${p[4]==null?'':p[4].toFixed(1)}</b></button>`;
function panel(t,id){const p=P(id),n=p[0],a=R[t].find(x=>x[1]==id),o=moves(R[t],id),sw=o.filter(x=>x[0]=='swap').sort((a,b)=>(P(b[1])[4]||0)-(P(a[1])[4]||0)),to=o.filter(x=>x[0]=='to');
 if(mode=='drop')return`<h2 id="shead">Drop ${n}?</h2><p>Any team could then pick up ${n}.</p>${btn('dropyes',id,`Drop ${n}`,'class="fill"')}${btn('close','','Keep')}`;
 return`<div class="ctop"><div><h2 id="shead">Move ${n}</h2><p class="m">Now at ${a[0]=='BN'?'bench':a[0]}${p[4]==null?'':`, ${p[4].toFixed(1)} points a game`}</p></div>${btn('close','','Close')}</div>${sw.length?`<h3>Swap with</h3>${sw.map(x=>opt('swap',x[1],P(x[1]),spot(R[t].find(y=>y[1]==x[1])[0]).replace('bench','Bench'))).join('')}`:''}${to.map(x=>btn(...x)).join('')}${o.length?'':'<p>There\'s nowhere to move this player right now.</p>'}${btn('drop',id,`Drop ${n}`)}`}
function sheet(){const d=$('sheet');if(mode=='signin')return;let c='';if(open&&R[ctx]?.some(p=>p[1]==open))c=panel(ctx,open);else if(mode=='pickdrop')c=`<div class="ctop"><div><h2 id="shead">Add ${P(want)[0]}</h2><p>Your roster is full. Who should go?</p></div>${btn('close','','Close')}</div>${R[me].filter(p=>!locked(p[1])&&place(R[me],want,p)).sort((a,b)=>(P(a[1])[4]??99)-(P(b[1])[4]??99)).map(p=>opt('trade',p[1],P(p[1]),spot(p[0]).replace('bench','Bench'))).join('')}`;
 $('sheetin').innerHTML=c;if(c&&!d.open){d.showModal();d.scrollTop=0}else if(!c&&d.open)d.close()}
function roster(t){const l=R[t],ok=can(t);
 const rows=s=>{const h=l.filter(p=>p[0]==s);return h.map(p=>line(s,p[1],locked(p[1])?'<span class="g m">Locked</span>':ok?btn('open',p[1],'Move',`data-t="${t}"`,'Move '+P(p[1])[0]):'<span></span>')).join('')+(starter([s])?`<div class="pl"><span class="m">${s}</span><b>Empty spot</b><span></span></div>`.repeat(QUOTA[s]-h.length):'')};
 return`<h3>Starting</h3>${STARTS.map(rows).join('')}<h3>Bench</h3>${rows('BN')||'<p>Empty</p>'}${rows('IR')?`<h3>IR</h3>${rows('IR')}`:''}`}
const sched=i=>`<table><tr><th>Wk</th><th>Opponent</th><th>Result</th><th class="r">Score</th></tr>${log(i).map(x=>`<tr><td>${x.w}</td><td>${N(x.o)}</td><td>${res(x)}</td><td class="r nw">${f(x.a)}-${f(x.b)}</td></tr>`).join('')}</table>`;
const h2h=i=>{const m={};log(i).forEach(x=>{const o=m[x.o]??={w:0,l:0,a:0,b:0};x.a>x.b?o.w++:x.a<x.b&&o.l++;o.a+=x.a;o.b+=x.b});return`<table><tr><th>Opponent</th><th>Record</th><th class="r">Points for / against</th></tr>${order.filter(o=>m[o]).map(o=>`<tr><td>${N(o)}</td><td class="nw">${m[o].w}-${m[o].l}</td><td class="r">${f(m[o].a)} / ${f(m[o].b)}</td></tr>`).join('')}</table>`};
const more=(i,z)=>`<details id="d-g${z}"><summary>Games this season</summary><div>${sched(i)}</div></details><details id="d-h${z}"><summary>Record against each team</summary><div>${h2h(i)}</div></details>`;
const rename=(t,z)=>`<details id="d-n${z}"><summary>Rename this team</summary><div><label for="nm${z}">New name</label><input id="nm${z}" maxlength="30" value="${N(t)}">${btn('name',t,'Save name','class="fill"')}</div></details>`;
/* ---- player card ---- */
const COL={QB:['Pass','TD','Int','Rush','TD'],RB:['Att','Rush','Rec','Yds','TD'],WR:['Tgt','Rec','Yds','TD'],K:['FG','XP'],DEF:['PA','Sack','Int','Fum','TD']};COL.TE=COL.WR;
const BIG={QB:[[2,'Passing yards'],[3,'Passing TDs'],[4,'Interceptions'],[5,'Rushing yards']],RB:[[3,'Rushing yards'],[5,'Receiving yards'],[4,'Catches'],[6,'Touchdowns']],WR:[[3,'Catches'],[4,'Receiving yards'],[5,'Touchdowns'],[2,'Targets']],K:[[2,'Field goals made'],[3,'Field goals tried'],[4,'Extra points made'],[5,'Extra points tried']],DEF:[[2,'Points allowed'],[3,'Sacks'],[4,'Interceptions'],[6,'Touchdowns']]};BIG.TE=BIG.WR;
let card='';
function drawCard(){const p=P(card),t=owner()[card],nx=D.nfl[p[1]],g=window.STATS?.[card]||[],sum=c=>g.reduce((a,x)=>a+x[c],0);
 const rank=p[3]>0?Object.values(POOL).filter(x=>x[2]==p[2]&&x[3]>p[3]).length+1:0,best=g.length?g.reduce((a,b)=>b.at(-1)>a.at(-1)?b:a):0;
 const cells=x=>p[2]=='K'?[`${x[2]}/${x[3]}`,`${x[4]}/${x[5]}`]:x.slice(2,-1);
 $('cardin').innerHTML=`<div class="ctop"><div><h2 id="cname">${p[0]}</h2><p>${p[1]} ${p[2]} ${p[6]?`<span class="tag">${TAG[p[6]]}</span>`:''}<br><span class="m">${t?`On ${N(t)}`:'Free agent'}${nx?`. Plays ${nx.join(' ')}`:''}</span></p></div><button data-a="shut">Close</button></div>
 <div class="tiles"><div><b class="big">${p[4]==null?'-':p[4].toFixed(1)}</b>Points a game</div><div><b class="big">${p[3]==null?'-':p[3].toFixed(1)}</b>Total points</div><div><b class="big">${rank?p[2]+rank:'-'}</b>Rank</div></div>
 ${!window.STATS?`<p>${cardErr?'The stats didn\'t load. Close this and tap the player again.':'Loading stats...'}</p>`:!g.length?'<p>No games played this season.</p>':`<table>${BIG[p[2]].map(([c,n])=>`<tr><td>${n}</td><td class="r"><b>${sum(c).toLocaleString('en-US')}</b></td></tr>`).join('')}${best?`<tr><td>Best game</td><td class="r"><b>${f(best.at(-1))}</b> in week ${best[0]}</td></tr>`:''}</table>
 <h3>Every game</h3><table class="gl"><tr><th>Wk</th><th>Opp</th>${COL[p[2]].map(c=>`<th class="r">${c}</th>`).join('')}<th class="r">Pts</th></tr>${[...g].reverse().map(x=>`<tr><td>${x[0]}</td><td class="nw">${x[1]}</td>${cells(x).map(c=>`<td class="r nw">${c}</td>`).join('')}<td class="r"><b>${x.at(-1).toFixed(1)}</b></td></tr>`).join('')}</table>`}`}
let cardErr=false,cardLoad=false;
function openCard(i){card=i;cardErr=false;drawCard();if(!$('card').open)$('card').showModal();$('card').scrollTop=0;
 if(window.STATS||cardLoad)return;cardLoad=true;const x=document.createElement('script');x.src='stats.js';x.onload=()=>{cardLoad=false;drawCard()};x.onerror=()=>{cardLoad=false;cardErr=true;x.remove();drawCard()};document.head.append(x)}
/* ---- screens ---- */
let picking=false;
function hero(){
 if(!me||picking){$('switch').hidden=true;$('hero').innerHTML=`<h2 style="margin-top:22px">Which team is yours?</h2><div class="choose">${order.map(i=>btn('mine',i,N(i))).join('')}</div>`;return}
 $('switch').hidden=false;const t=T[me],g=games.find(g=>g[0]==17&&(g[1]==me||g[2]==me));
 if(!g){$('hero').innerHTML=`<div class="vs"><div><span>${ord(t.r)} place</span><div class="n">${N(me)}</div><div class="big">${rec(t)}</div></div></div><p class="lace">Season over</p>`;return}
 const m=g[1]==me,o=m?g[2]:g[1],done=g[3]!=null,a=done?(m?g[3]:g[4]):expect(me),b=done?(m?g[4]:g[3]):expect(o),lab=g[5].toLowerCase()+(g[5]=='Consolation'?' game':'');
 $('hero').innerHTML=`<div class="vs"><div><span>${rec(t)}, ${ord(t.r)}</span><div class="n">${N(me)}</div><div class="big">${a.toFixed(0)}</div></div><div class="n">vs</div><div><span>${rec(T[o])}, ${ord(T[o].r)}</span><div class="n">${N(o)}</div><div class="big">${b.toFixed(0)}</div></div></div><div class="bar"><i style="width:${a+b?a/(a+b)*100:50}%"></i></div><p class="lace">${done?`Final, week 17 ${lab}. ${how(a,b)}, ${f(a)} to ${f(b)}.`:`Week 17 ${lab}. Expected points.`}</p>`}
function sub(p){const l=R[me],o=l.filter(b=>b[0]=='BN'&&!locked(b[1])&&!P(b[1])[6]&&fit(p[0],b[1])).map(b=>P(b[1])[0]);if(o.length)return`On your bench: ${o.join(' or ')}.`;
 const x=l.find(b=>b[0]=='Flex'),y=x&&x!=p&&P(x[1])[2]==p[0]&&!P(x[1])[6]?l.filter(b=>b[0]=='BN'&&!P(b[1])[6]&&fit('Flex',b[1])).map(b=>P(b[1])[0]):[];
 return y.length?`You could move ${P(x[1])[0]} from Flex to ${p[0]} and start ${y.join(' or ')} at Flex.`:'No healthy bench player fits, so add a free agent.'}
function home(){const el=$('v-home');if(!me||picking){el.innerHTML='';return}
 const st=R[me].filter(starter),bad=st.filter(p=>P(p[1])[6]&&!locked(p[1])),holes=STARTS.filter(s=>count(R[me],s)<QUOTA[s]),plays=games.some(g=>g[0]==17&&(g[1]==me||g[2]==me)&&g[3]==null);
 el.innerHTML=`${plays?`<h2>${holes.length||bad.some(p=>hurt(P(p[1])[6]))?'Fix your lineup':'Your lineup is set'}</h2>${holes.map(s=>`<div class="warn"><b>Fill your ${s} spot</b><br>It's empty right now.</div>`).join('')}${bad.map(p=>{const x=P(p[1]),h=hurt(x[6]);return`<div class="warn"><b>${h?'Take out':'Check on'} ${x[0]}</b> <span class="tag">${TAG[x[6]]}</span><br>${sub(p)}</div>`}).join('')}`:`<h2>${N(me)}</h2>`}${roster(me)}`}
function plist(){const el=$('plist');
 const o=owner(),q=$('find').value.trim().toLowerCase(),ps=posf,fr=!$('taken').checked;
 const l=Object.keys(POOL).filter(i=>(!ps||P(i)[2]==ps)&&(!fr||!o[i])&&P(i)[0].toLowerCase().includes(q)).sort((a,b)=>(P(b)[3]??-1)-(P(a)[3]??-1));
 el.innerHTML=`<p class="m">${l.length} ${fr?'available':'players'}</p>`+l.slice(0,shown).map(i=>line(P(i)[2],i,o[i]?`<span class="g">${o[i]==me?'<b>Yours</b>':N(o[i])}</span>`:locked(i)?'<span class="g m">Game started</span>':can(me)?btn('add',i,'Add','','Add '+P(i)[0]):'<span class="g">Free agent</span>')).join('')+(l.length>shown?`<p style="margin-top:14px">${btn('more','','Show more')}</p>`:l.length?'':'<p>No player matches that.</p>')}
function scores(){$('week').value=week;$('prev').disabled=week==1;$('next').disabled=week==17;
 const G=games.filter(g=>g[0]==week),k=g=>g[1]+'-'+g[2];
 const S=(g,j)=>{const a=g[2+j],b=g[5-j],w=a!=null&&a>b;return`<span class="${w?'w':''}">${N(g[j])}${w?' <span class="tag fill">Win</span>':''}</span>${edit?`<input id="s${k(g)}-${j}" inputmode="decimal" aria-label="${N(g[j])} score" value="${a??''}">`:`<span class="s ${w?'w':''}">${a==null?'':f(a)}</span>`}`};
 $('games').innerHTML=(G.some(g=>g[3]==null)&&!edit?'<p>Not played yet.</p>':'')+G.map(g=>`<div class="game g2">${g[5]?`<small>${g[5]}</small>`:''}${S(g,1)}${S(g,2)}</div>`).join('')+(week==16?'<p class="m" style="margin-top:12px">The Grandpa and Blessed be thy lineup consolation score is missing.</p>':'')+`<div class="acts" style="margin-top:16px">${edit?btn('savescores','','Save scores','class="fill"')+btn('close','','Cancel'):Store.isAdmin()?btn('edit','',G.some(g=>g[3]==null)?'Enter scores':'Fix a score'):''}</div>`}
function stand(){ $('v-standings').innerHTML=`<h2>Standings</h2><table><tr><th></th><th>Team</th><th>W-L</th><th class="r">For</th><th class="r x">Against</th><th class="r">Streak</th></tr>${order.map(i=>{const t=T[i];return`<tr class="${i==me?'me':''} ${t.r==8?'cut':''}"><td>${t.r}</td><td><button class="team" data-a="see" data-i="${i}">${N(i)}</button></td><td class="nw">${rec(t)}</td><td class="r">${t.pf.toLocaleString("en-US",{maximumFractionDigits:0})}</td><td class="r x">${t.pa.toLocaleString("en-US",{maximumFractionDigits:0})}</td><td class="r nw">${t.s}</td></tr>`}).join('')}</table>
<p class="m" style="margin-top:10px">Teams above the dashed line made the playoffs.</p><p><a class="btn" href="#history">Past seasons, records and rules</a></p>`}
function team(){$('pick').innerHTML=order.map(i=>`<option value="${i}">${N(i)}</option>`).join('');$('pick').value=view;const t=T[view];$('teamview').innerHTML=`<p><b>${rec(t)}</b>, ${ord(t.r)}. ${f(t.pf)} points for, ${f(t.pa)} against.</p>${roster(view)}${more(view,'t')}${can(view)?rename(view,'t'):''}`}
function hist(){const pow=[...ids].sort((a,b)=>all[b].w-all[a].w),k0=$('rd')?.value||0;
 $('v-history').innerHTML=`<h2>History</h2><h3>2025 champion: Grandpa</h3><p>Grandpa beat AL 118.33 to 72.70 in the final. Big Poppy took third over ORKM by 1.20.</p><table><tr><th></th><th>2025 team</th><th class="r">Regular season</th></tr>${D.y25.map((x,k)=>`<tr><td>${k+1}</td><td>${x[0]}</td><td class="r">${x[1]}</td></tr>`).join('')}</table>
 <h3>All-time records, 2021 to 2026</h3><table><tr><th>Record</th><th>Holder</th><th class="r"></th></tr>${D.records.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td class="r"><b>${x[2]}</b></td></tr>`).join('')}</table>
 <h3>2026 draft</h3><div class="wk"><select id="rd" aria-label="Draft round">${D.draft.map((_,k)=>`<option value="${k}">Round ${k+1}</option>`).join('')}</select></div><div id="dr"></div>
 <h3>If everyone played everyone, every week</h3><p>This takes schedule luck out. Each week your score is compared with all nine other teams.</p><table><tr><th></th><th>Team</th><th>W-L</th><th class="r">Schedule luck</th></tr>${pow.map((i,k)=>{const d=T[i].w-all[i].w/9;return`<tr class="${i==me?'me':''}"><td>${k+1}</td><td>${N(i)}</td><td class="nw">${all[i].w}-${all[i].l}</td><td class="r">${Math.abs(d)<.05?'Even':`${Math.abs(d).toFixed(1)} ${d>0?'extra wins':'fewer wins'}`}</td></tr>`}).join('')}</table>
 <h3>League scoring</h3><table>${D.rules.map(x=>`<tr><td><b>${x[0]}</b><br>${x[1]}</td></tr>`).join('')}</table>`;
 const dr=()=>{const k=+$('rd').value,o=k%2?[...D.slots].reverse():D.slots;$('dr').innerHTML=`<table><tr><th>Pick</th><th>Player</th><th>Team</th></tr>${D.draft[k].map((p,j)=>`<tr class="${o[j]==me?'me':''}"><td>${k*10+j+1}</td><td>${p}</td><td>${N(o[j])}</td></tr>`).join('')}</table>`};$('rd').value=k0;$('rd').onchange=dr;dr()}
const when=a=>{const d=new Date(a),n=new Date();return d.toDateString()==n.toDateString()?d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):d.toLocaleDateString('en-US',{month:'short',day:'numeric'})};
function movesList(){const nm=i=>`<button class="nm" data-a="stat" data-i="${i}">${P(i)[0]}</button>`,row=(t,x,w)=>`<div class="lg"><div><b>${t}</b><br>${x}</div><span class="m">${w}</span></div>`;
 const txt=e=>e.k=='swap'?`Swapped ${nm(e.a)} and ${nm(e.b)}`:e.k=='to'?`Moved ${nm(e.a)} to ${e.s=='BN'?'the bench':e.s}`:e.k=='drop'?`Dropped ${nm(e.a)}`:`Added ${nm(e.a)}${e.b?`, dropped ${nm(e.b)}`:''}`;
 $('v-moves').innerHTML=`<h2>Recent moves</h2>${LOG.map(e=>row(N(e.t),txt(e),when(e.at))).join('')}${D.moves.map(x=>row(esc(x[0]),`Added ${x[2]}, dropped ${x[3]}`,x[1])).join('')}`}
/* ---- sign in ---- */
function account(){const w=$('who');if(!me||picking||screen()!='home'){w.innerHTML='';return}const u=Store.user,o=Store.owners[me],row=(t,b='')=>`<span>${t}</span>${b}`;
 w.innerHTML=!Store.on()?row('Sign-in is coming soon. For now you can look around and watch live.'):!Store.ready?'':!u?row(`Sign in to change ${N(me)}.`,btn('signin','','Sign in','class="fill"')):Store.noAdmin?row('Do you run this league?',btn('lead','','Yes, I do','class="fill"')):Store.owns(me)?'':!o&&!Store.team()?row(`Is ${N(me)} your team?`,btn('claim',me,'Yes, it\'s mine','class="fill"')):Store.isAdmin()?row(`You run the league, so you can change ${N(me)} too.`):row(`${N(me)} ${o?'belongs to someone else':'isn\'t yours'}.`,Store.team()?btn('mine',Store.team(),'My team'):'')
 if(u&&!w.innerHTML)w.innerHTML=row('You\'re signed in.',btn('signout','','Sign out'))}
let joining=false;
function signin(msg=''){const keep=$('em')?.value||'';mode='signin';$('sheetin').innerHTML=`<div class="ctop"><h2 id="shead">${joining?'Create your account':'Sign in'}</h2>${btn('close','','Close')}</div><form id="sf"><label for="em">Email</label><input id="em" type="email" autocomplete="email" required value="${esc(keep)}"><label for="pw">Password</label><input id="pw" type="password" minlength="6" autocomplete="${joining?'new-password':'current-password'}" required>${msg?`<p role="alert"><b>${esc(msg)}</b></p>`:''}<button class="fill" style="width:100%;min-height:50px">${joining?'Create account':'Sign in'}</button></form>${btn('join','',joining?'I already have an account':'I\'m new here')}${joining?'':'<p class="m" style="margin-top:14px">Forgot your password? Ask whoever runs the league to reset it.</p>'}`;
 if(!$('sheet').open)$('sheet').showModal();
 $('sf').onsubmit=async e=>{e.preventDefault();const m=$('em').value.trim(),p=$('pw').value;try{joining?await Store.auth.createUserWithEmailAndPassword(m,p):await Store.auth.signInWithEmailAndPassword(m,p);open=mode=want='';$('sheetin').innerHTML='';$('sheet').close();draw()}catch(x){const c=x?.code||'';signin(/email-already/.test(c)?'That email already has an account. Sign in instead.':/weak/.test(c)?'Use a password with at least 6 characters.':/invalid-email/.test(c)?'Check that email address.':/network/.test(c)?'No connection. Try again.':/too-many/.test(c)?'Too many tries. Wait a few minutes.':'That email and password don\'t match.')}}}
const foe=()=>{const g=games.find(g=>g[0]==17&&(g[1]==me||g[2]==me));return g?(g[1]==me?g[2]:g[1]):ids.find(i=>i!=me&&!games.some(g=>g[0]==17&&(g[1]==i||g[2]==i)))};
let kicks=0;setInterval(()=>{if(!edit&&!$('sheet').open&&!$('card').open&&document.activeElement?.tagName!='INPUT'&&['home','players','teams'].includes(screen())){const k=Object.values(D.kick).filter(x=>Date.parse(x)<=now()).length;if(k!=kicks){kicks=k;draw()}}},20000);
const live=()=>Live.show({me,opp:me&&foe(),R,name:N});
function draw(){const was=[...document.querySelectorAll('details[open]')].map(d=>d.id);calc();hero();home();plist();scores();stand();team();hist();movesList();sheet();was.forEach(i=>$(i)&&($(i).open=true));$('hero').hidden=screen()!='home';account();if(screen()=='live')live()}
const screen=()=>{const h=location.hash.slice(1);return['home','live','players','scores','standings','teams','moves','history'].includes(h)?h:'home'};
function route(){const v=screen(),lg=['standings','scores','teams','moves','history'].includes(v);$('seg').hidden=!lg;$('hero').hidden=v!='home';
 document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!='v-'+v);
 document.querySelectorAll('nav a,#seg a').forEach(a=>a.hash=='#'+v||a.closest('nav')&&(lg&&a.hash=='#standings')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));v=='live'?live():Live.hide();account();scrollTo(0,0)}
/* ---- taps ---- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,i=b.dataset.i,l=ctx?copy(R[ctx]):[];
 if((a=='swap'&&(locked(open)||locked(i)))||(a=='to'&&locked(open))||(a=='dropyes'&&locked(i))||(a=='add'&&locked(i))||(a=='trade'&&(locked(want)||locked(i)))){open=mode=want='';draw();return say('Not saved. That game already started.')}
 if(a=='mine'){picking=false;me=view=+i;put('league-team',me);location.hash='home';draw();return route()}
 if(a=='see'){view=+i;location.hash='teams';return}
 if(a=='signin'){joining=false;return signin()}
 if(a=='join'){joining=!joining;return signin()}
 if(a=='signout')return Store.auth.signOut();
 if(a=='claim')return Store.claim(i).then(()=>say('Saved. This is your team now.'),()=>say('Not saved. Someone may have just claimed that team.'));
 if(a=='lead')return Store.lead().then(()=>say('Saved. You run the league now.'),()=>say('Not saved. Try again.'));
 if(a=='stat')return openCard(i);if(a=='shut')return $('card').close();
 if(a=='more'){shown+=60;return plist()}
 if(a=='open'){const t=+b.dataset.t;open=i;ctx=t;mode=''}
 else if(a=='close'){open=mode=want='';edit=false}
 else if(['swap','to','dropyes'].includes(a)&&!can(ctx)||['add','trade'].includes(a)&&!can(me))return say('Not saved. That isn\'t your team.');
 else if(a=='drop')mode='drop';
 else if(a=='swap'){const x=l.find(p=>p[1]==open),y=l.find(p=>p[1]==i);[x[0],y[0]]=[y[0],x[0]];return change(ctx,l,`Saved. Swapped ${P(open)[0]} and ${P(i)[0]}.`,{k:'swap',a:open,b:i})}
 else if(a=='to'){l.find(p=>p[1]==open)[0]=i;return change(ctx,l,`Saved. Moved ${P(open)[0]}.`,{k:'to',a:open,s:i})}
 else if(a=='dropyes')return change(ctx,l.filter(p=>p[1]!=i),`Saved. Dropped ${P(i)[0]}.`,{k:'drop',a:i});
 else if(a=='add'){if(owner()[i])return draw();const n=place(R[me],i);if(n)return change(me,n,`Saved. Added ${P(i)[0]}.`,{k:'add',a:i});want=i;open='';mode='pickdrop';return sheet()}
 else if(a=='trade'){const n=place(R[me],want,R[me].find(p=>p[1]==i));if(n&&!owner()[want])return change(me,n,`Saved. Added ${P(want)[0]} and dropped ${P(i)[0]}.`,{k:'add',a:want,b:i})}
 else if(a=='undo'&&undo){const[t,old,was]=undo;undo=null;if(pack(R[t]).players.join()!=was)return say('Can\'t undo. That team has changed since.');const o=owner();if(old.some(p=>o[p[1]]&&o[p[1]]!=t))return say('Can\'t undo. Another team has that player now.');R[t]=old;if(db&&logged)db.collection('moves').doc(logged).delete().catch(()=>{});logged='';draw();return save('rosters',t,pack(old),'Undone')}
 else if(a=='edit')edit=true;
 else if(a=='savescores'){const o={...(SCORES[week]||{})};for(const g of games.filter(g=>g[0]==week)){const k=g[1]+'-'+g[2],v=[1,2].map(j=>$('s'+k+'-'+j).value.trim());if(!v[0]&&!v[1])continue;const n=v.map(Number);if(v.some(x=>!x)||n.some(x=>!Number.isFinite(x)||Math.abs(x)>500))return say(`Check the ${NAMES[g[1]]} and ${NAMES[g[2]]} scores. Both need a number.`);o[k]=n}
  SCORES[week]=o;edit=false;undo=null;draw();return save('scores',week,{games:o})}
 else if(a=='name'){const v=b.parentElement.querySelector('input').value.trim().slice(0,30);if(!v)return say('Type a team name first.');NAMES[i]=v;undo=null;draw();return save('names',i,{name:v},'Saved the new name.')}
 draw()});
$('switch').onclick=()=>{picking=true;location.hash='home';draw();route()};
$('find').oninput=$('taken').onchange=()=>{shown=60;plist()};
$('fpos').onclick=e=>{const b=e.target.closest('button');if(!b)return;posf=b.dataset.p;document.querySelectorAll('#fpos button').forEach(x=>x.setAttribute('aria-pressed',x==b));shown=60;plist()};
addEventListener('scroll',()=>{if(screen()=='players'&&innerHeight+scrollY>document.body.scrollHeight-900&&document.querySelector('#plist [data-a=more]')){shown+=60;plist()}},{passive:true});
$('week').innerHTML=Array.from({length:17},(_,k)=>`<option value="${k+1}">Week ${k+1}${['',', quarterfinals',', semifinals',', finals'][Math.max(0,k-13)]}</option>`).join('');
const go=w=>{week=w;edit=false;scores()};$('week').onchange=e=>go(+e.target.value);$('prev').onclick=()=>go(week-1);$('next').onclick=()=>go(week+1);
$('sheet').onclick=e=>{if(e.target==$('sheet')){open=mode=want='';sheet()}};$('sheet').addEventListener('cancel',()=>{open=mode=want=''});
$('card').onclick=e=>{if(e.target==$('card'))$('card').close()};
$('pick').onchange=e=>{view=+e.target.value;open='';team()};
addEventListener('hashchange',()=>{if(screen()!='home')picking=false;open=mode='';edit=false;if(ready&&!/^(Not|Saving)/.test($('status').textContent))say('');draw();route()});draw();route();setTimeout(()=>{if(!ready)say('Loading saved changes...')},2500);
(async()=>{let d=null;try{d=await Store.open(()=>{if(!me&&Store.team()){me=view=Store.team();put('league-team',me)}if(!edit&&document.activeElement?.tagName!='INPUT')draw();else account()})}catch{say('Couldn\'t reach the saved teams. Check your connection and reopen.');return}
 if(!d){ready=true;return draw()}
 const seen=new Set();let bad=false;
 const sub=(col,use)=>d.collection(col).onSnapshot(s=>{if(s.metadata?.fromCache&&!seen.has(col))return;s.docs.forEach(x=>{if(!pending[col+x.id])use(x.id,x.data())});seen.add(col);
  if(!ready&&seen.size==3){ready=true;db=d;say('')}if(!edit&&document.activeElement?.tagName!='INPUT')draw()},()=>{bad=true;say('Saved changes couldn\'t be loaded. Reopen the app to try again.')});
 sub('rosters',(i,x)=>{const l=R[i]&&unpack(x.players);if(l)R[i]=l});
 sub('names',(i,x)=>{if(T[i]&&typeof x.name=='string'&&x.name.trim())NAMES[i]=x.name.trim().slice(0,30)});
 sub('scores',(w,x)=>{const o={};for(const k in x.games||{}){const v=x.games[k];if(Array.isArray(v)&&v.length==2&&v.every(Number.isFinite))o[k]=v}SCORES[w]=o});
 d.collection('moves').orderBy('at','desc').limit(40).onSnapshot(s=>{LOG=s.docs.map(x=>x.data()).filter(e=>T[e.t]&&['swap','to','drop','add'].includes(e.k)&&Object.hasOwn(POOL,e.a)&&(e.k=='swap'?Object.hasOwn(POOL,e.b):!e.b||Object.hasOwn(POOL,e.b))&&(e.k!='to'||Object.hasOwn(QUOTA,e.s))&&Number.isFinite(e.at));movesList()},()=>{});
 setTimeout(()=>{if(!ready&&!bad)say('Still loading saved changes. Check your connection.')},10000)})();
}
