// Saving and sign-in. These two settings are meant to be public; setup.sql decides who may change what.
const DATABASE='TEST_DATABASE'in window?window.TEST_DATABASE:{url:'https://fzkdrtonedutumtzqepf.supabase.co',key:'sb_publishable_JuxwsSLLIPyUwQ7zTDTS2Q_Fx1zdyBh'};
const Store={ready:false,user:null,admin:'',noAdmin:false,owners:{},on(){return!!DATABASE},
 isAdmin(){return!!this.user&&this.admin==this.user.uid},
 owns(t){return!!this.user&&this.owners[t]==this.user.uid},
 can(t){return this.ready&&(this.owns(t)||this.isAdmin())},
 team(){return this.user?+Object.keys(this.owners).find(t=>this.owners[t]==this.user.uid)||0:0},
 async open(changed){
  if(!DATABASE)return null;
  if(!window.supabase)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const S=supabase.createClient(DATABASE.url,DATABASE.key),docs={},L=[];this.S=S;
  const own=()=>{const o=docs.owners||{};this.owners={};for(const t in o)this.owners[t]=o[t].uid;this.admin=docs.config?.admin?.uid||'';this.noAdmin=!this.admin;this.ready=true},
  tell=c=>{if(!c||c=='owners'||c=='config'){own();changed()}L.forEach(l=>(!c||l.c==c)&&l.f())};
  const pull=async()=>{const{data,error}=await S.from('league_docs').select('col,id,data');if(error)throw error;for(const k in docs)delete docs[k];data.forEach(r=>(docs[r.col]??={})[r.id]=r.data);tell()};
  const call=async(f,a)=>{const{error}=await S.rpc(f,a);if(error)throw Error(/taken/.test(error.message)?'taken':/locked/.test(error.message)?'locked':/not yours|permission/.test(error.message)?'not yours':error.message)};this.call=call;
  this.auth={signInWithEmailAndPassword:async(email,password)=>{const{error}=await S.auth.signInWithPassword({email,password});if(error)throw{code:/rate|too many/i.test(error.message)?'too-many':/fetch|network/i.test(error.message)?'network':'wrong'}},
   createUserWithEmailAndPassword:async(email,password)=>{const{data,error}=await S.auth.signUp({email,password});if(error)throw{code:/already/i.test(error.message)?'email-already':/password/i.test(error.message)?'weak':/rate|too many/i.test(error.message)?'too-many':/email/i.test(error.message)?'invalid-email':'network'};if(!data.session)throw{code:'email-already'}},
   signOut:()=>S.auth.signOut()};
  S.auth.onAuthStateChange((_,s)=>{const u=s?.user?.id||'';if(u!=(this.user?.uid||'')){this.user=u?{uid:u}:null;setTimeout(changed)}});
  await pull();
  S.channel('league').on('postgres_changes',{event:'*',schema:'public',table:'league_docs'},p=>{const r=p.eventType=='DELETE'?p.old:p.new,c=docs[r.col]??={};if(p.eventType=='DELETE')delete c[r.id];else c[r.id]=r.data;tell(r.col)}).subscribe();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull().catch(()=>{})});
  const put=(c,id,v)=>{(docs[c]??={})[id]=v;tell(c)};
  return{collection(c){return{orderBy(){return this},limit(){return this},
   onSnapshot(f){const g=()=>{let d=Object.entries(docs[c]||{}).map(([id,v])=>({id,data:()=>v}));if(c=='moves')d=d.sort((a,b)=>b.data().at-a.data().at).slice(0,40);f({metadata:{fromCache:false},docs:d})};L.push({c,f:g});setTimeout(g)},
   doc:id=>({set:async v=>{await call('save_'+c,{doc_id:String(id),doc:v});put(c,id,v)},delete:async()=>{await call('delete_move',{doc_id:String(id)});if(docs[c])delete docs[c][id];tell(c)}})}}}},
 async claim(t){await this.call('claim_team',{doc_id:String(t)})},
 async lead(){await this.call('lead_league',{})}};
