// Saving and sign-in. FIREBASE holds the project's public web settings (these are not secret; firestore.rules does the protecting).
const FIREBASE=window.TEST_FIREBASE||null;
const Store={ready:false,user:null,admin:'',owners:{},on(){return!!FIREBASE},
 isAdmin(){return!!this.user&&this.admin==this.user.uid},
 owns(t){return!!this.user&&this.owners[t]==this.user.uid},
 can(t){return this.ready&&(this.owns(t)||this.isAdmin())},
 team(){return this.user?+Object.keys(this.owners).find(t=>this.owners[t]==this.user.uid)||0:0},
 async open(changed){
  if(!FIREBASE)return null;
  const load=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
  if(!window.firebase){const v='https://www.gstatic.com/firebasejs/10.14.1/firebase-';await load(v+'app-compat.js');await Promise.all([load(v+'auth-compat.js'),load(v+'firestore-compat.js')])}
  firebase.initializeApp(FIREBASE);const fs=firebase.firestore();this.fs=fs;this.auth=firebase.auth();
  this.auth.onAuthStateChanged(u=>{this.user=u;changed()});
  fs.collection('owners').onSnapshot(s=>{this.owners={};s.docs.forEach(d=>this.owners[d.id]=d.data().uid);this.ready=true;changed()},()=>{});
  fs.collection('config').doc('admin').onSnapshot(d=>{this.admin=d.exists?d.data().uid:'';this.noAdmin=!d.exists;changed()},()=>{});
  /* rosters save in one step that first checks no other team has the player */
  const start=t=>START[t].map(p=>p.join('|'));
  return{collection:c=>c!='rosters'?fs.collection(c):{onSnapshot:(a,b)=>fs.collection(c).onSnapshot(a,b),doc:id=>({set:v=>fs.runTransaction(async x=>{
   const all=Object.keys(START).filter(t=>t!=id),docs=await Promise.all(all.map(t=>x.get(fs.collection(c).doc(t))));
   const taken=new Set(docs.flatMap((d,i)=>(d.exists?d.data().players:start(all[i])).map(p=>p.split('|')[1])));
   if(v.players.some(p=>taken.has(p.split('|')[1])))throw Error('taken');x.set(fs.collection(c).doc(String(id)),v)})})}}},
 claim(t){return this.fs.collection('owners').doc(String(t)).set({uid:this.user.uid,at:Date.now()})},
 release(t){return this.fs.collection('owners').doc(String(t)).delete()},
 lead(){return this.fs.collection('config').doc('admin').set({uid:this.user.uid})}};
