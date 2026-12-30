// Turns one game's feed into fantasy points under the league's scoring rules.
const Score=(()=>{
const ABB={WSH:'Was',LAR:'LAR',LAC:'LAC',LV:'LV',NE:'NE',NO:'NO',NYG:'NYG',NYJ:'NYJ',GB:'GB',KC:'KC',SF:'SF',TB:'TB'},team=a=>ABB[a]||a[0]+a.slice(1).toLowerCase();
const num=x=>{const n=parseFloat(x);return Number.isFinite(n)?n:0},pair=x=>String(x||'0-0').split(/[-/]/).map(num);
const bonus=(y,t)=>t.reduce((a,[c,b])=>a+(y>=c?b:0),0),norm=s=>s.toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g,'').replace(/[^a-z]/g,'');
const allowed=x=>x==0?10:x<7?8:x<14?4:x<21?1:x<28?0:x<35?-1:-4,yardage=y=>y<300?0:y<400?-3:y<500?-4:-5;
const made=d=>d<20?1:d<30?2:d<40?3:d<50?4:d<60?5:6,missed=d=>d<20?-5:d<30?-4:d<40?-3:d<50?-2:-1;
/* "C.Stroud" or "Am.St. Brown" in a play belongs to this player? */
const short=n=>{const w=n.replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/,'').split(' '),e=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return new RegExp('(^|[^A-Za-z])'+e(w[0][0])+"[A-Za-z.'-]{0,4}\\.\\s?"+e(w.slice(1).join(' '))+'(?![a-z])')};
const live=t=>{const i=t.lastIndexOf('REVERSED');return i<0?t:t.slice(i)},dead=t=>/No Play|NULLIFIED/i.test(t);
function read(S){
 const comp=S.header?.competitions?.[0]||{},cs=comp.competitors||[],side={},id2={};
 cs.forEach(c=>{const t=team(c.team.abbreviation);side[c.homeAway]={t,score:num(c.score)};id2[c.team.id]=t});
 const st=comp.status?.type?.state||'pre',home=side.home?.t,away=side.away?.t,other={[home]:away,[away]:home};
 const G={state:st,home,away,hs:side.home?.score||0,as:side.away?.score||0,detail:comp.status?.type?.shortDetail||'',pts:{},stat:{},plays:[]};
 if(st=='pre'||!home)return G;
 const plays=[];const dr=[...(S.drives?.previous||[])];const cur=S.drives?.current;if(cur&&!dr.some(d=>d.id==cur.id))dr.push(cur);
 dr.forEach(d=>(d.plays||[]).forEach(p=>plays.push({id:p.id,q:p.period?.number||1,ck:p.clock?.displayValue||'',txt:p.text||'',type:p.type?.text||'',y:num(p.statYardage),hs:num(p.homeScore),as:num(p.awayScore),wall:p.wallclock||'',off:id2[p.start?.team?.id]||id2[d.team?.id],a:p.start?.yardLine,b:p.end?.yardLine,down:p.start?.down||0,dist:p.start?.distance||0,next:p.end?.shortDownDistanceText||'',nt:id2[p.end?.team?.id],dr:d.id})));
 G.plays=plays;
 /* players: straight from the box score */
 const box={},who={};
 (S.boxscore?.players||[]).forEach(T=>{const t=id2[T.team.id]||team(T.team.abbreviation);(T.statistics||[]).forEach(c=>(c.athletes||[]).forEach(a=>{const k=a.athlete.id;who[k]={n:a.athlete.displayName,t};const o=box[k]??={};const v={};(c.keys||[]).forEach((x,i)=>v[x]=a.stats?.[i]);o[c.name]=v}))});
 const add=(k,n)=>G.pts[k]=(G.pts[k]||0)+n;
 for(const k in box){const o=box[k],L=[];
  if(o.passing){const y=num(o.passing.passingYards),t=num(o.passing.passingTouchdowns),i=num(o.passing.interceptions);add(k,y/25+4*t-2*i+bonus(y,[[350,2],[400,3],[450,4]]));L.push(`${o.passing['completions/passingAttempts']}, ${y} yds, ${t} TD, ${i} int`)}
  if(o.rushing){const y=num(o.rushing.rushingYards),t=num(o.rushing.rushingTouchdowns);add(k,y/10+6*t+bonus(y,[[150,2],[200,3],[250,4]]));L.push(`${o.rushing.rushingAttempts} runs, ${y} yds, ${t} TD`)}
  if(o.receiving){const y=num(o.receiving.receivingYards),t=num(o.receiving.receivingTouchdowns);add(k,y/10+6*t+bonus(y,[[100,2],[150,3],[200,4]]));L.push(`${o.receiving.receptions} catches, ${y} yds, ${t} TD`)}
  if(o.fumbles){const n=num(o.fumbles.fumbles),l=num(o.fumbles.fumblesLost);add(k,-n-l);if(n)L.push(`${n} fumble${n>1?'s':''}, ${l} lost`)}
  if(o.kickReturns){const y=num(o.kickReturns.kickReturnYards);add(k,y/20+6*num(o.kickReturns.kickReturnTouchdowns));L.push(`${y} kick return yds`)}
  if(o.puntReturns){const y=num(o.puntReturns.puntReturnYards);add(k,y/20+6*num(o.puntReturns.puntReturnTouchdowns));L.push(`${y} punt return yds`)}
  if(o.kicking){const x=pair(o.kicking['extraPointsMade/extraPointAttempts']);add(k,x[0]-2*(x[1]-x[0]));L.push(`${o.kicking['fieldGoalsMade/fieldGoalAttempts']} field goals, ${x[0]}/${x[1]} extra points`)}
  G.stat[k]=L.join('; ')}
 const find=(name,t,cat)=>{const c=Object.keys(who).filter(k=>who[k].t==t&&(!cat||box[k][cat]));return c.find(k=>short(who[k].n).test(name))||(cat=='kicking'&&c.length==1?c[0]:null)};
 /* defence totals from the team box, the rest from plays */
 const ts={};(S.boxscore?.teams||[]).forEach(x=>{const m={};(x.statistics||[]).forEach(s=>m[s.name]??=s.displayValue);ts[id2[x.team.id]||team(x.team.abbreviation)]=m});
 const D={};[home,away].forEach(t=>D[t]={x:0,free:0,out:0});
 let ph=0,pa=0;
 for(const p of plays){const raw=p.txt,t=live(raw),off=p.off,def=other[off];
  const dh=p.hs-ph,da=p.as-pa;if(p.hs>=ph)ph=p.hs;if(p.as>=pa)pa=p.as;
  const two=t.match(/TWO-POINT CONVERSION ATTEMPT\.(.*?)ATTEMPT SUCCEEDS/i);
  if(two&&!/DEFENSIVE TWO-POINT/i.test(t)){Object.keys(who).filter(k=>who[k].t==off&&short(who[k].n).test(two[1])).forEach(k=>add(k,2))}
  if(/DEFENSIVE TWO-POINT.*SUCCEEDS/i.test(t)&&D[def])D[def].x+=2;
  const main=t.split(/TWO-POINT CONVERSION ATTEMPT/i)[0];
  if(/SAFETY/.test(main)&&(dh==2||da==2)){const w=dh==2?home:away;D[w].x+=2;D[other[w]].free+=2}
  if(dead(main))continue;
  const fg=main.match(/([A-Za-z.'\- ]+?) (\d+) yards? field goal is (GOOD|No Good|BLOCKED)/i);
  if(fg){const k=find(fg[1],off,'kicking'),d=+fg[2];if(k)add(k,/^good$/i.test(fg[3])?made(d):missed(d))}
  if(/(punt|field goal|extra point) is blocked/i.test(main)&&D[def])D[def].x+=2;
  const kick=/kicks |punts |field goal|onside/i.test(main);
  if(!kick&&def&&/TOUCHDOWN/i.test(main)&&(def==home?dh:da)>=6){D[off].free+=6;
   if(/INTERCEPTED/i.test(main)){const k=Object.keys(who).find(k=>who[k].t==off&&box[k].passing&&short(who[k].n).test(main.split(' pass ')[0]));if(k)add(k,-4)}}
 }
 /* three and outs */
 const by={};plays.forEach(p=>(by[p.dr]??=[]).push(p));
 for(const k in by){const l=by[k].filter(p=>p.down>0&&!/^(Timeout|Official Timeout|End |Two-minute|Penalty$)/i.test(p.type)),e=l.findIndex(p=>/punts? \d|punt is blocked/i.test(p.txt)&&!dead(p.txt));if(e<0)continue;
  const u=l.slice(0,e+1),off=u[e].off;if(u.some(p=>p.off!=off)||!D[other[off]])continue;let first=false;
  for(let i=1;i<u.length;i++){const g=off==home?u[i].a-u[i-1].a:u[i-1].a-u[i].a;if(u[i].down==1&&(u[i-1].down>1||(g>0&&u[i].dist>=10)||(g>0&&!dead(u[i-1].txt)&&u[i-1].y>=u[i-1].dist)))first=true}
  const n=u.slice(0,e).filter(p=>!dead(p.txt)).length;if(!first&&n<=4)D[other[off]].out++}
 for(const t of[home,away]){const o=ts[other[t]]||{},m=ts[t]||{},pa=(t==home?G.as:G.hs)-D[t].free,y=num(o.totalYards),sk=pair(o.sacksYardsLost)[0],it=num(o.interceptions),fr=num(o.fumblesLost),td=num(m.defensiveTouchdowns),f4=pair(o.fourthDownEff),st4=Math.max(0,f4[1]-f4[0]);
  G.pts['D-'+t]=sk+2*it+2*fr+6*td+st4+D[t].x+D[t].out+allowed(Math.max(0,pa))+yardage(y);
  const pl=(n,w,z)=>n?`${n} ${n>1?z||w+'s':w}`:'';G.stat['D-'+t]=[`${Math.max(0,pa)} points and ${y} yards allowed`,pl(sk,'sack'),pl(it,'int'),pl(fr,'fumble won','fumbles won'),pl(td,'TD'),pl(st4,'fourth-down stop'),pl(D[t].out,'three and out','three and outs')].filter(Boolean).join(', ')}
 for(const k in G.pts)G.pts[k]=Math.round(G.pts[k]*100)/100;
 G.who=who;return G}
return{read,team,short,norm}})();
if(typeof module!='undefined')module.exports=Score;
