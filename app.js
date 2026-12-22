import {names,alias,derangement,inviteCode,targetRotation} from './logic.mjs';
import {firebaseConfig,adminUid} from './firebase-config.js';
const $=id=>document.getElementById(id);
const show=(id,yes=true)=>{$(id).hidden=!yes};
const msg=(s='',admin=false)=>$(admin?'adminNotice':'notice').textContent=s;
const colors=['#9f3540','#287657','#caa14c','#245b4a','#aa3c40','#2d7860','#ba8d3e','#356351','#a42b40','#26765c'];
let rotation=0,muted=false, spinning=false, state={}, player, auth, db, F,A, app, activeUser, stopPlayer, stopStatuses, secondary;
names.forEach(n=>{const opt=document.createElement('option');opt.value=n;opt.textContent=n;$('person').append(opt)});
function wheel(){
 const ctx=$('wheel').getContext('2d');ctx.clearRect(0,0,700,700);
 const r=350,unit=Math.PI/5;
 ctx.save();ctx.translate(r,r);
 names.forEach((n,i)=>{const middle=-Math.PI/2+i*unit;
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,333,middle-unit/2,middle+unit/2);ctx.closePath();ctx.fillStyle=colors[i];ctx.fill();ctx.strokeStyle='#f4dba0';ctx.lineWidth=2;ctx.stroke();
 ctx.save();ctx.rotate(middle+Math.PI/2);ctx.fillStyle='#fff9e8';ctx.textAlign='center';ctx.font='bold 26px system-ui';ctx.fillText(n,0,-253);ctx.restore()});
 ctx.beginPath();ctx.arc(0,0,339,0,Math.PI*2);ctx.strokeStyle='#e6bb68';ctx.lineWidth=16;ctx.stroke();
 for(let i=0;i<50;i++){let a=i*2*Math.PI/50;ctx.beginPath();ctx.arc(340*Math.cos(a),340*Math.sin(a),3.6,0,Math.PI*2);ctx.fillStyle='#fff0c5';ctx.fill()}
 ctx.restore();
}
wheel();
function renderStatus(){
 const count=names.filter(n=>state[n]?.revealed).length;
 $('count').textContent=count+'/10';$('bar').style.width=count*10+'%';
 $('people').replaceChildren(...names.map(n=>{
 const row=document.createElement('div');row.className='person'+(state[n]?.revealed?' drawn':'');
 const avatar=document.createElement('span');avatar.className='avatar';avatar.textContent=n[0];
 const name=document.createElement('span');name.textContent=n;
 const s=document.createElement('small');s.textContent=!activeUser?'Por consultar':state[n]?.revealed?'✓ Listo':'Pendiente';
 row.append(avatar,name,s);return row}));
}
renderStatus();$('count').textContent='—/10';
function ready(on){$('enter').disabled=!on;$('adminLogin').querySelector('button').disabled=!on;}
ready(false);
function clearResult(){show('result',false);$('recipient').textContent='';}
function setView(){
 const admin=activeUser?.uid===adminUid;
 show('login',!activeUser);show('game',!!activeUser&&!admin);
 show('adminLogin',!admin);show('adminPanel',admin);
 if(admin){show('admin');show('login',false);}
 if(!admin){show('codes',false);show('exportCodes',false)}
}
function renderPlayer(){
 if(!player){$('greeting').textContent='Preparando tu participación…';$('spin').disabled=true;return}
 $('greeting').textContent='¡Hola, '+player.name+'!';
 $('spin').disabled=spinning;
 $('spin').textContent=player.revealed?'Consultar mi amigo secreto':'Girar ruleta ✨';
 $('gameHint').textContent=player.revealed?'Tu sorteo está guardado. Puedes consultar el mismo resultado.':'La ruleta revelará únicamente tu amigo secreto.';
}
function revealUI(name){
 $('recipient').textContent=name;show('result');$('spin').disabled=false;
 $('spin').textContent='Consultar mi amigo secreto';
}
function fireworks(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const host=$('confetti');host.replaceChildren();
 for(let i=0;i<55;i++){const el=document.createElement('i');el.className='confetto';el.style.left=Math.random()*100+'%';el.style.background=colors[i%colors.length];el.style.setProperty('--x',(Math.random()*240-120)+'px');el.style.animationDelay=Math.random()*.45+'s';host.append(el)}
 setTimeout(()=>host.replaceChildren(),3500);
}
function chime(){
 if(muted)return;
 try{const ctx=new(window.AudioContext||window.webkitAudioContext)();ctx.resume();[523,659,784,1047].forEach((freq,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);o.frequency.value=freq;g.gain.setValueAtTime(.10,ctx.currentTime+i*.13);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+i*.13+.35);o.start(ctx.currentTime+i*.13);o.stop(ctx.currentTime+i*.13+.36)});setTimeout(()=>ctx.close(),1200)}catch{}
}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'🔇 Sonido desactivado':'🔊 Sonido activo'};
$('adminToggle').onclick=()=>{show('admin',$('admin').hidden);if(!$('admin').hidden)$('admin').scrollIntoView({behavior:'smooth'})};
const playerRef=uid=>F.doc(db,'players',uid);
const statusRef=name=>F.doc(db,'status',name);
function friendly(e){
 if(e.code==='auth/invalid-credential'||e.code==='auth/wrong-password'||e.code==='auth/user-not-found')return 'Nombre o código incorrecto.';
 if(e.code==='permission-denied')return 'Acceso denegado. Comprueba las reglas y tu cuenta.';
 if(e.code==='auth/too-many-requests')return 'Demasiados intentos. Espera un momento.';
 if(!navigator.onLine)return 'Sin conexión. Conéctate a internet para continuar.';
 return e.message||'No se pudo completar la operación.';
}
async function boot(){
 if(!firebaseConfig.projectId||!firebaseConfig.apiKey||!adminUid){$('connection').textContent='Pendiente de configuración';msg('La aplicación está preparada. Falta conectar el proyecto Firebase para iniciar el sorteo.');return}
 try{
 const core=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js');
 A=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js');
 F=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js');
 app=core.initializeApp(firebaseConfig);auth=A.getAuth(app);db=F.getFirestore(app);
 await A.setPersistence(auth,A.browserSessionPersistence);
 secondary=A.getAuth(core.initializeApp(firebaseConfig,'provisioning'));
 await A.setPersistence(secondary,A.inMemoryPersistence);
 ready(true);
 A.onAuthStateChanged(auth,user=>{activeUser=user;stopPlayer?.();stopPlayer=null;player=null;clearResult();spinning=false;setView();
 stopStatuses?.();stopStatuses=null;state={};renderStatus();
 if(!user){$('connection').textContent='Firebase preparado · inicia sesión';$('connection').classList.remove('online');$('count').textContent='—/10';}
 else{
  stopStatuses=F.onSnapshot(F.collection(db,'status'),snap=>{state={};snap.docs.forEach(d=>state[d.id]=d.data());renderStatus();$('connection').textContent=snap.metadata.fromCache?'Sincronizando…':'Sorteo conectado';$('connection').classList.toggle('online',!snap.metadata.fromCache)},e=>{$('connection').textContent='Error de conexión';msg(friendly(e))});

 }

 if(user&&user.uid!==adminUid){stopPlayer=F.onSnapshot(playerRef(user.uid),snap=>{
 const oldRound=player?.round;player=snap.exists()?snap.data():null;
 if(oldRound&&player?.round!==oldRound){clearResult();msg('Se inició un nuevo sorteo.');}
 renderPlayer();if(!player)msg('El administrador aún no ha preparado tu participación.');
 },e=>msg(friendly(e)))}
 });
 }catch(e){$('connection').textContent='No conectado';msg(friendly(e))}
}
$('loginForm').onsubmit=async e=>{e.preventDefault();if(!auth)return;try{$('enter').disabled=true;msg();await A.signInWithEmailAndPassword(auth,alias($('person').value),$('code').value.trim().toUpperCase());$('code').value=''}catch(e){msg(friendly(e))}finally{$('enter').disabled=false}};
$('logout').onclick=async()=>{if(auth)await A.signOut(auth);msg();clearResult()};
$('adminLogin').onsubmit=async e=>{e.preventDefault();if(!auth)return;try{msg('',true);const credential=await A.signInWithEmailAndPassword(auth,$('adminEmail').value,$('adminPass').value);
 $('adminPass').value='';if(credential.user.uid!==adminUid){await A.signOut(auth);throw new Error('Esta cuenta no es administradora.')}
 }catch(e){msg(friendly(e),true)}};
$('adminOut').onclick=async()=>{if(auth)await A.signOut(auth);$('codes').textContent='';msg('',true)};
$('spin').onclick=async()=>{
 if(!player||!activeUser||spinning)return;
 if(player.revealed){revealUI(player.recipient);return}
 spinning=true;$('spin').disabled=true;clearResult();msg('Guardando tu sorteo…');
 const uid=activeUser.uid,round=player.round;
 try{
 const record=await F.runTransaction(db,async tx=>{
 const p=await tx.get(playerRef(uid));if(!p.exists())throw new Error('No existe tu participación.');
 const v=p.data();const s=await tx.get(statusRef(v.name));if(!s.exists()||s.data().round!==round||v.round!==round)throw new Error('El sorteo cambió. Inténtalo nuevamente.');
 if(!v.revealed){tx.update(playerRef(uid),{revealed:true});tx.update(statusRef(v.name),{revealed:true})}
 return v;
 });
 msg('¡Mucha suerte!');rotation=targetRotation(record.recipient,rotation);$('wheel').style.transform='rotate('+rotation+'deg)';
 await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?200:4600));
 if(activeUser?.uid===uid&&player?.round===round){revealUI(record.recipient);msg();fireworks();chime()}
 }catch(e){msg(friendly(e))}finally{spinning=false;renderPlayer()}
};
let inviteDraft;
function draftKey(){return 'amigo-secreto-codes-'+firebaseConfig.projectId+'-'+adminUid}
function getDraft(){try{return JSON.parse(sessionStorage.getItem(draftKey()))}catch{return null}}
function renderCodes(draft){const text=names.map(n=>n+': '+draft[n]).join('\n');
 $('codes').textContent=text;show('codes');show('exportCodes');inviteDraft=text;
}
$('exportCodes').onclick=()=>{if(!inviteDraft||activeUser?.uid!==adminUid)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['Códigos privados - Amigo Secreto\n\n'+inviteDraft+'\n'],{type:'text/plain'}));a.href=url;a.download='Invitaciones-privadas.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
async function writeRound(users){
 const assignments=derangement(),round=crypto.randomUUID(),batch=F.writeBatch(db);
 for(const name of names){const uid=users[name];if(!uid)throw new Error('Falta el usuario '+name);
 batch.set(playerRef(uid),{name,recipient:assignments[name],round,revealed:false});
 batch.set(statusRef(name),{uid,round,revealed:false});
 }
 await batch.commit();
}
function adminBusy(on){$('setup').disabled=on;$('reset').disabled=on}
$('setup').onclick=async()=>{
 if(activeUser?.uid!==adminUid)return;
 adminBusy(true);msg('',true);
 try{
 const existing=await F.getDocsFromServer(F.collection(db,'status'));
 if(!existing.empty){const draft=getDraft();if(draft){renderCodes(draft);msg('Las invitaciones ya existen. Descarga los códigos si aún no lo hiciste.',true)}else msg('El sorteo ya fue creado. Usa las invitaciones originales.',true);return}
 let draft=getDraft();
 if(!draft){draft=Object.fromEntries(names.map(n=>[n,inviteCode()]));sessionStorage.setItem(draftKey(),JSON.stringify(draft))}
 renderCodes(draft);
 const users={};
 for(const n of names){msg('Preparando cuenta de '+n+'…',true);let c;
 try{c=await A.createUserWithEmailAndPassword(secondary,alias(n),draft[n])}catch(e){if(e.code!=='auth/email-already-in-use')throw e;c=await A.signInWithEmailAndPassword(secondary,alias(n),draft[n])}
 users[n]=c.user.uid;await A.signOut(secondary)
 }
 await writeRound(users);msg('¡Sorteo creado! Descarga y comparte cada código solo con su dueño.',true)
 }catch(e){msg(friendly(e)+' Conserva esta sesión y los códigos para reintentar.',true)}finally{adminBusy(false)}
};
$('reset').onclick=async()=>{
 if(activeUser?.uid!==adminUid)return;
 if(!confirm('¿Reiniciar el sorteo? Todos recibirán nuevas asignaciones. Los códigos se conservan.'))return;
 adminBusy(true);
 try{const s=await F.getDocsFromServer(F.collection(db,'status'));const users=Object.fromEntries(s.docs.map(d=>[d.id,d.data().uid]));
 if(names.some(n=>!users[n]))throw new Error('Primero crea las invitaciones.');
 await writeRound(users);msg('Nuevo sorteo iniciado.',true)
 }catch(e){msg(friendly(e),true)}finally{adminBusy(false)}
};
boot();
