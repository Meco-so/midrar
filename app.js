// Midrar Academy app. Data and sign-in run on Firebase; settings are in config.js.
import {initializeApp} from 'firebase/app';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail,sendEmailVerification,updateProfile,GoogleAuthProvider,signInWithPopup,connectAuthEmulator} from 'firebase/auth';
import {initializeFirestore,connectFirestoreEmulator,collection,doc,setDoc,updateDoc,deleteDoc,addDoc,onSnapshot,writeBatch} from 'firebase/firestore';
import {firebaseConfig,OWNER_EMAILS} from './config.js';

const CONFIGURED=!!(firebaseConfig&&firebaseConfig.apiKey&&!/^PASTE/.test(firebaseConfig.apiKey));
const fbApp=CONFIGURED?initializeApp(firebaseConfig):null;
const auth=CONFIGURED?getAuth(fbApp):null;
const fs=CONFIGURED?initializeFirestore(fbApp,{ignoreUndefinedProperties:true}):null;
// Local testing only: http://localhost:PORT/?emu uses the Firebase emulators instead of the real project.
if(CONFIGURED&&location.hostname==='localhost'&&new URLSearchParams(location.search).has('emu')){connectAuthEmulator(auth,'http://localhost:9099',{disableWarnings:true});connectFirestoreEmulator(fs,'localhost',8080)}
// Small wrapper so the screens can call db.collection(c).doc(id).set(...) as before.
const FDB={collection:col=>({doc:id=>({set:d=>setDoc(doc(fs,col,id),d),update:d=>updateDoc(doc(fs,col,id),d),delete:()=>deleteDoc(doc(fs,col,id))}),add:d=>addDoc(collection(fs,col),d)})};

{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mins=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const hm=m=>m==null?'–':Math.floor(m/60)+':'+String(Math.round(m)%60).padStart(2,'0');
const DOW=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dObj=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd)};
const fmt=d=>{const o=dObj(d);return DOW[o.getDay()]+' '+o.getDate()+' '+MON[o.getMonth()]};
const iso=o=>o.getFullYear()+'-'+String(o.getMonth()+1).padStart(2,'0')+'-'+String(o.getDate()).padStart(2,'0');
const S={entries:{},entryDate:null,staff:{},days:{},absent:{},events:{},notes:{},reviews:{},lessons:{},approvals:{},behaviour:{},register:{},kpi:{},messages:{},seen:{},who:{},curriculum:{},lpView:'day',users:{},me:null,rname:null,seenAtOpen:null,role:{owner:false,editor:false},week:null,plan:null,editPlan:null,dirty:false,loaded:{},view:'today',day:null,period:'4w',person:null,canWrite:null,uid:null,names:{},db:FDB,user:null,err:null};
const VIEWS=['today','entry','staff','buses','lessons','behaviour','messages','students','calendar','kpi','reviews','report','people','homework'];
const ROLE_TABS={};
const MODE='app';
const ROLE_VIEWS={owner:['today','entry','staff','buses','lessons','behaviour','homework','messages','students','calendar','kpi','reviews','report','people'],admin:['today','entry','students','staff','buses','calendar'],teacher:['lessons','behaviour','homework','messages']};
let ALLOWED=[];const RO=false;

const SUBL={admin:'Staff arrival times and absent students',teacher:'Daily lesson plans, behaviour notes and messages from the principal'};

try{const h=location.hash.slice(1);if(VIEWS.includes(h))S.view=h}catch(e){}
const weekOf=d=>{const o=dObj(d);while(o.getDay()!==6)o.setDate(o.getDate()-1);return iso(o)};
const addDays=(d,n)=>{const o=dObj(d);o.setDate(o.getDate()+n);return iso(o)};
const short=d=>fmt(d).replace(/^\w+ /,'');
const todayISO=()=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Mogadishu',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(e){return iso(new Date())}};
const isFri=d=>dObj(d).getDay()===5;
const nextSchool=d=>isFri(d)?addDays(d,1):d;
const planDay=p=>p.date||p.week;
const planOn=(p,d)=>p.date?p.date===d:p.week===weekOf(d);
const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const PROG={start:'Starting a new topic',continue:'Continuing the topic',finish:'Finishing the topic'};
const KIND={missing:'Plan not received',missed:'Missed plan',empty:'Incomplete plan',note:'Message'};
const curFor=(cls,subj)=>Object.values(S.curriculum).find(c=>norm(c.cls)===norm(cls)&&norm(c.subject)===norm(subj));
const topicOpts=(cls,subj)=>((curFor(cls,subj)||{}).topics||[]).map(t=>`<option value="${esc(t)}">`).join('');
const schoolDaysBetween=(a,b)=>{let n=0,d=a,i=0;while(d<=b&&i++<400){if(!isFri(d))n++;d=addDays(d,1)}return n};
const myMsgs=()=>Object.entries(S.messages[S.me]?.items||{}).map(([id,m])=>({id,...m})).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
const unread=()=>{const s=String(S.seen[S.me]?.at||'');return myMsgs().filter(m=>String(m.at)>s).length};
const uidOf=c=>Object.values(S.users).some(u=>u.staff===c&&u.role==='teacher')?c:undefined;
const planWhyNot=d=>!d?'Choose the lesson day.':isFri(d)?'Friday is not a school day.':d<todayISO()?'That day is over. A lesson plan can only be sent for today or a later day.':'';
const when=t=>{if(!t)return'';const o=new Date(t);if(isNaN(o))return'';return DOW[o.getDay()].slice(0,3)+' '+o.getDate()+' '+MON[o.getMonth()]+' at '+o.getHours()+':'+String(o.getMinutes()).padStart(2,'0')};
const sentAt=p=>p.sent||p.at;const stamp=p=>`Sent ${when(sentAt(p))}${p.at&&p.at!==sentAt(p)?' · changed '+when(p.at):''}`;
const CLASS_ORDER=['Year 1 (KinderWorld)','Year 1','Year 2','Year 3','Year 4','Year 5','Year 6','Year 7','Year 8','Year 9','Intensive'];
const students=()=>S.register.students?.list||[];
const classes=()=>{const s=[...new Set(students().map(x=>x.cls))];const l=s.length?s:CLASS_ORDER.slice();return l.sort((a,b)=>(CLASS_ORDER.indexOf(a)+99)%99-(CLASS_ORDER.indexOf(b)+99)%99)};
const BEH_CATS={positive:['Excellent work','Helping others','Good manners','Effort and progress','Leadership','Qur\'an progress'],concern:['Disrupting the lesson','Homework not done','Disrespect','Fighting','Late to class','Uniform','Phone or device','Other']};
const allPlans=()=>{const o=[];Object.entries(S.lessons).forEach(([uid,doc])=>Object.entries(doc.plans||{}).forEach(([pid,p])=>o.push({uid,pid,staff:doc.staff,...p,ap:S.approvals[uid]?.[pid]})));return o};
const T=()=>S.rolesKnown&&!S.role.editor;
const allNotes=()=>{const o=[];Object.entries(S.behaviour).forEach(([uid,doc])=>Object.entries(doc.notes||{}).forEach(([nid,n])=>o.push({uid,nid,staff:doc.staff,...n})));return o};
const planState=p=>!p.ap?'wait':(p.at>p.ap.at?'resub':p.ap.status);
const pill=p=>({wait:'<span class="pill wait">Waiting</span>',resub:'<span class="pill wait">Resubmitted</span>',approved:'<span class="pill ok">Approved</span>',returned:'<span class="pill late">Sent back</span>'})[planState(p)];
const myStaff=()=>S.me||'';
const periodRange=()=>{const ds=periodDays();const t=iso(new Date());return [ds[0]||t,ds.length?(ds[ds.length-1]>t?ds[ds.length-1]:t):t]};

function dayRows(d){
  const doc=S.days[d]||S.entries[d];if(!doc)return[];
  return (doc.entries||[]).map(e=>{const p=S.staff[e.c]||{name:e.c,short:e.c,dept:'',start:'6:40'};const a=mins(e.t),s=mins(p.start);const late=a!=null&&s!=null?Math.max(0,a-s):0;return{c:e.c,p,t:e.t,a,s,late}}).sort((x,y)=>(x.a??9999)-(y.a??9999));
}
const sortedDays=()=>[...new Set([...Object.keys(S.days),...Object.keys(S.entries).filter(d=>(S.entries[d].entries||[]).length)])].sort();
const absMap=()=>{const m={};Object.entries(S.entries).forEach(([d,e])=>{if((e.absent||[]).length)m[d]={date:d,students:e.absent}});Object.assign(m,S.absent);return m};
function periodDays(){
  const all=sortedDays();if(!all.length)return[];
  const last=dObj(S.day||all[all.length-1]);
  if(S.period==='all')return all.filter(d=>dObj(d)<=last);
  let from;
  if(S.period==='week'){from=new Date(last);while(from.getDay()!==6)from.setDate(from.getDate()-1)}
  else if(S.period==='4w'){from=new Date(last);from.setDate(from.getDate()-27)}
  else from=new Date(last.getFullYear(),last.getMonth(),1);
  return all.filter(d=>{const o=dObj(d);return o>=from&&o<=last});
}
function stats(codes){
  const ds=periodDays();const out={};
  codes.forEach(c=>out[c]={days:0,late:0,sum:0,minLate:0,trail:[]});
  ds.forEach(d=>{const rows=dayRows(d);const seen={};rows.forEach(r=>{if(!out[r.c])return;seen[r.c]=r;const o=out[r.c];o.days++;o.sum+=r.a;if(r.late>0){o.late++;o.minLate+=r.late}});codes.forEach(c=>out[c].trail.push(seen[c]?(seen[c].late>0?'l':'o'):'x'))});
  return {ds,out};
}
const periodLabel=()=>{const ds=periodDays();if(!ds.length)return'';return (S.period==='week'?'This school week':S.period==='4w'?'Last 4 weeks':S.period==='month'?'This month':'Since 3 Oct')+' · '+fmt(ds[0]).replace(/^\w+ /,'')+' – '+fmt(ds[ds.length-1]).replace(/^\w+ /,'')+' · '+ds.length+' school days'};
const periodPick=()=>`<form class="row" onsubmit="return false"><label>Period<select id="period">${[['week','This school week'],['4w','Last 4 weeks'],['month','This month'],['all','Since 3 Oct']].map(([v,l])=>`<option value="${v}"${S.period===v?' selected':''}>${l}</option>`).join('')}</select></label><span class="muted" style="padding-bottom:10px">${esc(periodLabel())}</span></form>`;

function drawBoard(box,rows){
  const draw=()=>{const W=box.clientWidth,H=box.clientHeight;if(!W)return;
    const L=W<520?78:118,R=16,T=26,B=28;const t0=330,t1=630;const x=m=>L+(Math.min(Math.max(m,t0),t1)-t0)/(t1-t0)*(W-L-R);
    const list=rows.filter(r=>r.a!=null&&r.a<t1+60);const rh=(H-T-B)/Math.max(list.length,1);
    let g='';for(let m=t0;m<=t1;m+=30){const X=x(m);g+=`<line x1="${X}" x2="${X}" y1="${T-6}" y2="${H-B}" stroke="var(--rule)"/>`;if(W>=520||m%60===0)g+=`<text x="${X}" y="${T-10}" text-anchor="middle" fill="var(--mute)">${hm(m)}</text>`}
    list.forEach((r,i)=>{const y=T+rh*i+rh/2;const X=x(r.a),Xs=x(r.s);const col=r.late>0?'var(--red)':'var(--ok)';const lab=W<520?r.p.short.slice(0,9):r.p.short;
      g+=`<text x="${L-10}" y="${y+4}" text-anchor="end">${esc(lab)}</text>`;
      if(r.late>0)g+=`<line x1="${Xs}" x2="${X}" y1="${y}" y2="${y}" stroke="var(--red)" stroke-width="${Math.max(3,Math.min(rh*.45,10))}"/>`;
      g+=`<line x1="${Xs}" x2="${Xs}" y1="${y-rh*.35}" y2="${y+rh*.35}" stroke="var(--ink)" stroke-width="1.5"/><circle cx="${X}" cy="${y}" r="${Math.max(3.5,Math.min(rh*.32,7))}" fill="${col}"/>`;
      if(r.late>=10&&rh>=13)g+=`<text x="${X+10}" y="${y+4}" fill="var(--red)">+${r.late}</text>`});
    g+=`<text x="${L}" y="${H-8}" fill="var(--mute)">Black tick = start time · dot = arrival · red = minutes late</text>`;
    box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Arrival times on a time axis">${g}</svg>`};
  const ro=new ResizeObserver(draw);ro.observe(box);
}

function vToday(){
  const d=S.day;if(!d)return empty('No attendance list has been added yet.');
  const rows=dayRows(d);const listed=rows.filter(r=>!['FH','MA'].includes(r.c));
  const late=listed.filter(r=>r.late>0),ok=listed.filter(r=>r.late===0);
  const missing=Object.entries(S.staff).filter(([c,p])=>p.active!==false&&p.dept!=='Support'&&!rows.some(r=>r.c===c)).map(([c,p])=>p.short);
  const worst=late.slice().sort((a,b)=>b.late-a.late)[0];
  const ab=(absMap()[d]?.students)||[];
  const head=late.length?`${late.length} of ${listed.length} arrived late on ${fmt(d)}`:`Everyone on the list was on time on ${fmt(d)}`;
  const h=Math.max(300,Math.min(rows.length*24+70,560));
  return `<h2 style="margin-top:6px">${esc(head)}</h2>
  <div class="tally"><div><span class="big">${ok.length}</span><small>On time</small></div><div class="late"><span class="big">${late.length}</span><small>Late</small></div><div><span class="big">${late.reduce((s,r)=>s+r.late,0)}</span><small>Minutes late in total</small></div><div><span class="big">${worst?esc(worst.p.short):'–'}</span><small>${worst?'Latest: +'+worst.late+' min at '+esc(worst.t):'Nobody late'}</small></div><div><span class="big">${ab.length}</span><small>Students absent</small></div></div>
  <div class="fig" id="board" style="height:${h}px"></div>
  <div class="grid2"><section><h2>Arrival list</h2><div class="scroll"><table class="stack"><thead><tr><th>Arrived</th><th>Name</th><th>Start</th><th>Status</th></tr></thead><tbody>${rows.map(r=>{const key=d+'_'+r.c;const n=S.notes[key];return `<tr><td data-l="Arrived"><span class="t">${esc(r.t)}</span></td><td data-l="Name"><b>${esc(r.p.short)}</b><div class="note">${esc(r.p.dept)}</div>${n?`<div class="note">Reason: ${esc(n.text)}${n.by?' · '+esc(S.names[n.by]||'Staff'):''}</div>`:''}${r.late>0&&(S.role.editor||MODE==='arrival'&&S.uid&&S.canWrite!==false)?`<button class="linkb" data-reason="${esc(key)}">${n?'Edit reason':'Add reason'}</button>`:''}</td><td data-l="Start" class="n">${esc(r.p.start)}</td><td data-l="Status">${r.late>0?`<span class="pill late">+${r.late} min</span>`:'<span class="pill ok">On time</span>'}</td></tr>`}).join('')}</tbody></table></div></section>
  <aside><h2>Not on the list</h2>${missing.length?`<div class="chips">${missing.map(m=>`<span class="chip">${esc(m)}</span>`).join('')}</div><p class="note">Absent, on leave, or left off the post. Check with Ustaad Ahmed.</p>`:'<p class="muted">Everyone is on the list.</p>'}
  <h2>Absent students</h2>${ab.length?`<ol>${ab.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:'<p class="muted">No absent-students section for this day.</p>'}
  <p class="note">Source: ${esc((S.days[d]||S.entries[d])?.source||'MDR WhatsApp list')}</p></aside></div>`;
}

function personTable(codes,title){
  const {out}=stats(codes);
  const rows=codes.filter(c=>out[c].days>0).map(c=>({c,p:S.staff[c],...out[c]})).sort((a,b)=>b.late-a.late||b.minLate-a.minLate);
  if(!rows.length)return '<p class="muted">No arrivals recorded in this period.</p>';
  return `<div class="scroll"><table class="stack"><thead><tr><th>${title}</th><th>Dept</th><th class="n">Days</th><th class="n">Late</th><th class="n">On time</th><th class="n">Avg arrival</th><th class="n">Min late</th><th>Last 10 days</th></tr></thead><tbody>${rows.map(r=>`<tr class="click" data-person="${esc(r.c)}"><td data-l="${title}"><b>${esc(r.p.short)}</b>${r.p.active===false?' <span class="muted">(left)</span>':''}</td><td data-l="Dept">${esc(r.p.dept)}${r.p.contract==='Part-time'?' · PT':''}</td><td data-l="Days" class="n">${r.days}</td><td data-l="Late" class="n ${r.late?'redt':''}"><b>${r.late}</b></td><td data-l="On time" class="n">${Math.round((r.days-r.late)/r.days*100)}%</td><td data-l="Avg arrival" class="n">${hm(r.sum/r.days)}</td><td data-l="Min late" class="n">${r.minLate}</td><td data-l="Last 10 days"><span class="dots">${r.trail.slice(-10).map(x=>`<i class="${x==='l'?'l':x==='x'?'x':''}"></i>`).join('')}</span></td></tr>`).join('')}</tbody></table></div><p class="note">Green dot on time, red dot late, grey not on that day's list. Click a name for their record.</p>`;
}
function personDetail(){
  const c=S.person;const p=S.staff[c];if(!p)return'';
  const ds=sortedDays().filter(d=>dayRows(d).some(r=>r.c===c)).slice(-20);
  const rows=ds.map(d=>({d,r:dayRows(d).find(r=>r.c===c)}));const maxL=Math.max(30,...rows.map(x=>x.r.late));
  const rv=Object.values(S.reviews).filter(r=>r.c===c).sort((a,b)=>b.date.localeCompare(a.date));
  return `<section class="panel" id="detail"><div class="top"><h2 style="margin:0">${esc(p.name)}</h2><button class="linkb" id="closeP">Close</button></div><p class="note">${esc(p.dept)} · ${esc(p.contract)} · starts ${esc(p.start)}</p>
  ${rows.map(x=>`<div class="brow"><span>${esc(fmt(x.d).replace(/day /,' '))}</span><div>${x.r.late>0?`<div class="bar r" style="width:${Math.max(2,x.r.late/maxL*100)}%"></div>`:'<div class="pill ok">On time</div>'}</div><span class="n" style="text-align:right">${esc(x.r.t)}${x.r.late?` <span class="redt">+${x.r.late}</span>`:''}</span></div>`).join('')}
  <p class="note">Last ${rows.length} days on the list.</p>${rv.length?`<h2>Reviews</h2>${rv.map(r=>`<p><b>${'★'.repeat(r.rating||0)}</b> ${esc(r.date)} · ${esc(r.text)}</p>`).join('')}`:''}</section>`;
}
const codesWhere=f=>Object.entries(S.staff).filter(([c,p])=>f(p)).sort((a,b)=>(a[1].order??0)-(b[1].order??0)).map(([c])=>c);
function vStaff(){const codes=codesWhere(p=>p.dept!=='Bus'&&p.dept!=='Support');return `${periodPick()}${S.person&&codes.includes(S.person)?personDetail():''}<h2>Teachers and admin, most late first</h2>${personTable(codes,'Teacher')}<p class="note">Farah Hasan (night security) and Mama Alia (kitchen and cleaning) are not on the WhatsApp lists; you confirmed they have never been late or absent.</p>`}
function vBuses(){
  const codes=codesWhere(p=>p.dept==='Bus');const {out}=stats(codes);
  const avg=codes.map(c=>({c,p:S.staff[c],a:out[c].days?out[c].sum/out[c].days:null})).filter(x=>x.a!=null).sort((a,b)=>b.a-a.a);
  const lo=380,hi=Math.max(440,...avg.map(x=>x.a))+5;
  return `${periodPick()}<h2>Average bus arrival against the 6:40 start</h2>${avg.map(x=>{const late=x.a>400;return `<div class="brow"><span><b>${esc(x.p.short)}</b></span><div style="position:relative;height:18px;border-left:1px solid var(--rule)"><div class="bar ${late?'r':''}" style="width:${(x.a-lo)/(hi-lo)*100}%;height:18px"></div><div style="position:absolute;top:-4px;bottom:-4px;left:${(400-lo)/(hi-lo)*100}%;border-left:2px solid var(--ink)"></div></div><span class="n" style="text-align:right">${hm(x.a)}</span></div>`}).join('')}<p class="note">Black line = 6:40 start. Bakaaro is the Sh Ali bus (driver Ader Ali). The 6:40 bus start is a placeholder until you set the real collection time.</p>
  ${S.person&&codes.includes(S.person)?personDetail():''}<h2>Each bus</h2>${personTable(codes,'Bus')}`;
}
function vStudents(){
  const AB=absMap();const ds=Object.keys(AB).sort();if(!ds.length)return empty('No absent-students lists yet.');
  const d=AB[S.day]?S.day:ds[ds.length-1];const cnt={},last={};
  ds.forEach(x=>(AB[x].students||[]).forEach(s=>{const k=s.toLowerCase();cnt[k]=(cnt[k]||0)+1;last[k]={n:s,d:x}}));
  const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]).slice(0,15);const mx=cnt[top[0]]||1;
  const recent=ds.slice(-15);const mxd=Math.max(...recent.map(x=>AB[x].students.length));
  const pick=MODE==='absence'?`<label class="note" for="absday">Day</label><br><select id="absday">${ds.slice().reverse().map(x=>`<option value="${x}"${x===d?' selected':''}>${esc(fmt(x))}</option>`).join('')}</select>`:'';
  return `${pick}<h2 style="margin-top:6px">${AB[d].students.length} students absent on ${esc(fmt(d))}</h2><div class="grid2"><section><ol>${AB[d].students.map(s=>`<li>${esc(s)} <span class="muted">· ${cnt[s.toLowerCase()]} days absent so far</span></li>`).join('')}</ol>
  <h2>Absent most often since 26 Oct</h2>${top.map(k=>`<div class="brow"><span title="${esc(last[k].n)}">${esc(last[k].n)}</span><div class="bar ${cnt[k]>=8?'r':''}" style="width:${cnt[k]/mx*100}%"></div><span class="n" style="text-align:right">${cnt[k]} days</span></div>`).join('')}<p class="note">Names are counted as written, so a child spelled two ways (Bushra / Bushro) shows twice.</p></section>
  <aside><h2>Absent per day</h2>${recent.map(x=>`<div class="brow"><span>${esc(fmt(x).replace(/day /,' '))}</span><div class="bar" style="width:${AB[x].students.length/mxd*100}%"></div><span class="n" style="text-align:right">${AB[x].students.length}</span></div>`).join('')}</aside></div>`;
}
function vCalendar(){
  const today=iso(new Date());const ev=Object.entries(S.events).map(([id,e])=>({id,...e})).sort((a,b)=>a.start.localeCompare(b.start));
  const next=ev.find(e=>e.kind==='exam'&&e.end>=today);const days=next?Math.round((dObj(next.start)-dObj(today))/864e5):null;
  return `${next?`<h2 style="margin-top:6px">${esc(next.title)} ${days>0?'start in '+days+' days':days===0?'start today':'are on now'}</h2><p class="muted">${esc(fmt(next.start))} to ${esc(fmt(next.end))}</p>`:''}
  <div class="grid2"><section>${ev.map(e=>`<div class="ev"><span class="t" style="font-size:18px">${esc(fmt(e.start).replace(/^\w+ /,''))}</span><div><b>${esc(e.title)}</b><div class="note">until ${esc(fmt(e.end))}${e.note?' · '+esc(e.note):''}</div></div><span class="pill ${e.kind==='exam'?'late':'ok'}">${e.kind==='exam'?'Exam':e.kind==='cat'?'CAT':e.kind==='term'?'Term':'Event'}</span></div>`).join('')||'<p class="muted">No dates yet.</p>'}
  <p class="note">Marks: CAT 1 (20) + mid-term (30) = Term 1; CAT 2 (20) + finals (30) = Term 2. CAT dates are not set yet. Add them here.</p></section>
  <aside class="panel"><h2 style="margin-top:0">Add a date</h2>${!S.role.editor?'<p class="muted">You can view dates but not add them.</p>':`<form id="evform"><p><label>What<br><input id="evt" required maxlength="80" style="width:100%" placeholder="CAT 1"></label></p><p><label>Type<br><select id="evk"><option value="cat">CAT</option><option value="exam">Exam</option><option value="event">Event</option><option value="term">Term</option></select></label></p><p style="display:flex;gap:8px;flex-wrap:wrap"><label>From<br><input type="date" id="evs" required></label><label>To<br><input type="date" id="eve" required></label></p><button class="btn red">Save date</button> <span id="evmsg" class="note"></span></form>`}</aside></div>`;
}
function vReviews(){
  const codes=codesWhere(p=>p.dept!=='Bus'&&p.dept!=='Support'&&p.active!==false);const sel=S.person&&codes.includes(S.person)?S.person:codes[0];
  const all=Object.entries(S.reviews).map(([id,r])=>({id,...r}));const rv=all.filter(r=>r.c===sel).sort((a,b)=>b.date.localeCompare(a.date));
  const {out}=stats([sel]);const o=out[sel];
  return `<form class="row" onsubmit="return false"><label>Teacher<select id="rvp">${codes.map(c=>`<option value="${c}"${c===sel?' selected':''}>${esc(S.staff[c].short)}</option>`).join('')}</select></label><span class="muted" style="padding-bottom:10px">${o.days?`${esc(periodLabel())}: late ${o.late} of ${o.days} days`:''}</span></form>
  <div class="grid2"><section><h2>${esc(S.staff[sel].name)}</h2>${rv.length?rv.map(r=>`<div class="ev"><span class="t" style="font-size:18px">${esc(fmt(r.date).replace(/^\w+ /,''))}</span><div><b style="color:var(--red)">${'★'.repeat(r.rating||0)}<span style="color:var(--rule)">${'★'.repeat(5-(r.rating||0))}</span></b><div>${esc(r.text)}</div><div class="note">${esc(S.names[r.by]||'Staff')}</div></div><span></span></div>`).join(''):'<p class="muted">No reviews written yet for this teacher.</p>'}</section>
  <aside class="panel"><h2 style="margin-top:0">Write a review</h2>${S.canWrite===false?'<p class="muted">You can read reviews but not write them.</p>':`<form id="rvform"><div class="stars" id="stars">${[1,2,3,4,5].map(i=>`<button type="button" data-s="${i}" aria-label="${i} stars">★</button>`).join('')}</div><p><label>Date<br><input type="date" id="rvd" required value="${iso(new Date())}"></label></p><p><label>What you saw (lesson, standing, checking books, participation)<br><textarea id="rvt" required maxlength="2000"></textarea></label></p><button class="btn red">Save review</button> <span id="rvmsg" class="note"></span></form>`}<p class="note">Only you can see reviews. They count towards the Teacher KPI.</p></aside></div>`;
}
function vEntry(){
  const d=S.entryDate||(S.entryDate=iso(new Date()));const o=dObj(d);
  const pick=`<form class="row" onsubmit="return false"><label>Day<input type="date" id="entd" value="${d}"></label><span class="muted" style="padding-bottom:10px">${esc(fmt(d))}</span></form>`;
  if(o.getDay()===5)return pick+empty('Friday is not a school day.');
  if(S.days[d]){const rows=dayRows(d);return pick+`<div class="msg">This day is already recorded (${esc(S.days[d].source||'MDR WhatsApp list')}), with ${rows.length} arrivals. To correct a time, ask the principal.</div>`}
  if(S.canWrite===false)return pick+empty('You can view the board but not enter arrivals. Ask the principal for Contributor access.');
  const cur=S.entries[d]||{};const tm={};(cur.entries||[]).forEach(e=>tm[e.c]=e.t);
  const codes=codesWhere(p=>p.active!==false&&p.dept!=='Support');
  const done=!!cur.complete,synced=!!cur.synced;
  return pick+`<form id="entform"><div class="grid2"><section><h2>Arrival times</h2><p class="note">Type each person's time as they arrive and press Save. Leave a box empty for anyone not in yet.</p><div class="scroll"><table><thead><tr><th>Name</th><th class="hide-sm">Dept</th><th class="n">Start</th><th>Arrived</th></tr></thead><tbody>${codes.map(c=>{const p=S.staff[c];const v=tm[c]?tm[c].padStart(5,'0'):'';return `<tr><td><b>${esc(p.short)}</b></td><td class="muted hide-sm">${esc(p.dept)}</td><td class="n">${esc(p.start)}</td><td><input type="time" data-c="${esc(c)}" value="${esc(v)}" aria-label="${esc(p.short)} arrival"></td></tr>`}).join('')}</tbody></table></div></section>
  <aside class="panel"><h2 style="margin-top:0">Absent students</h2><label class="note" for="enta">One name per line</label><textarea id="enta" rows="8">${esc((cur.absent||[]).join('\n'))}</textarea>
  <p><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="entc" style="min-height:auto;width:20px;height:20px"${done?' checked':''}> This day's list is finished</label></p><p class="note">Saved times show on the principal's board straight away.</p>
  <button class="btn red">Save</button> <span id="entmsg" class="note">${cur.at?'Last saved '+esc(new Date(cur.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})):''}</span></aside></div></form>`;
}
const teacherCodes=()=>codesWhere(p=>p.dept!=='Bus'&&p.dept!=='Support'&&p.active!==false);
const msgCodes=()=>teacherCodes().filter(c=>S.staff[c].dept!=='Administration');
const planCodes=()=>msgCodes().filter(c=>!S.staff[c].noPlan);
const noPlanNames=()=>msgCodes().filter(c=>S.staff[c].noPlan).map(c=>S.staff[c].short);
const meSelect=(id,sel,forOther)=>{if(!forOther&&!S.role.editor)return `<input type="hidden" id="${id}" value="${esc(S.me||'')}"><span class="note">Sending as <b>${esc(S.staff[S.me]?.short||'')}</b></span>`;const me=sel??myStaff();const codes=forOther?msgCodes():teacherCodes();return `<label>${forOther?'Teacher':'I am'}<br><select id="${id}" required><option value="">${forOther?'Choose the teacher':'Choose your name'}</option>${codes.map(c=>`<option value="${c}"${c===me?' selected':''}>${esc(S.staff[c].short)}</option>`).join('')}</select></label>`};
const cantWrite=what=>!S.uid?empty('Sign in to '+what+'.'):(!S.role.editor&&!S.me)?empty('Your account is not linked to a teacher name yet, so you cannot '+what+'. Ask the principal to link it on the People page.'):'';

function vLessons(){
  const t=todayISO();const d=S.pday||(S.pday=nextSchool(t));const wk=weekOf(d);
  const all=allPlans();const plans=all.filter(p=>planOn(p,d));
  const open=S.plan&&all.find(p=>p.uid+'__'+p.pid===S.plan);
  const teacher=cantWrite('submit lesson plans')||lessonForm(d);
  const rule='<p class="note">Lesson plans are daily: each plan is for one lesson day. A plan can be sent for today or any later school day, but not for a day that is over. Fridays are off.</p>';
  if(!S.role.owner)return (open?planDetail(open):'')+teacher+rule+(S.role.editor?'<p class="note">The principal sees the plans you type here and approves them or sends them back. You see the plans you typed and the principal\'s comments.</p>':'<p class="note">Only the principal sees the plans you send. You see your own plans and the principal\'s comments on them.</p>');
  const tog=`<div class="chips" style="margin:6px 0 2px"><button type="button" class="btn${S.lpView!=='cov'?' red':''}" data-lpview="day">Daily plans</button><button type="button" class="btn${S.lpView==='cov'?' red':''}" data-lpview="cov">Curriculum coverage</button></div>`;
  if(S.lpView==='cov')return tog+'<h2 style="margin-top:10px">What each class has covered</h2>'+vCoverage();
  const waiting=all.filter(p=>['wait','resub'].includes(planState(p))).length;
  const pc=planCodes();const rows=[...pc,...teacherCodes().filter(c=>!pc.includes(c)&&plans.some(p=>p.staff===c))].map(c=>({c,ps:plans.filter(p=>p.staff===c)}));
  const strip=`<div class="chips" style="margin:4px 0 8px">${[0,1,2,3,4,5].map(i=>{const x=addDays(wk,i);const n=new Set(all.filter(p=>planOn(p,x)&&pc.includes(p.staff)).map(p=>p.staff)).size;return `<button type="button" class="btn${x===d?' red':''}" data-pday="${x}" style="min-height:40px;padding:6px 10px;font-size:14px">${esc(DOW[dObj(x).getDay()].slice(0,3))} ${dObj(x).getDate()} · ${n}/${pc.length}</button>`}).join('')}</div>`;
  const picker=`<form class="row" onsubmit="return false"><label>Lesson day<input type="date" id="pday" value="${d}"></label><span class="muted" style="padding-bottom:10px">${esc(fmt(d))}${d===t?' · today':d<t?' · day over':''}</span></form>`;
  const head=`<h2 style="margin-top:6px">${rows.filter(r=>pc.includes(r.c)&&r.ps.length).length} of ${pc.length} teachers have a plan for ${esc(fmt(d))}${waiting?` · ${waiting} waiting for you`:''}</h2>`;
  const none=isFri(d)?'<span class="muted">No school</span>':d>t?'<span class="pill wait">Not yet</span>':'<span class="pill late">Missing</span>';
  return tog+head+picker+strip+(open?planDetail(open):'')+teacher+`<h2>Plans for ${esc(fmt(d))}</h2><div class="scroll"><table class="stack"><thead><tr><th>Teacher</th><th>Plan</th><th>Status</th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="Teacher"><b>${esc(S.staff[r.c].short)}</b><div class="note">${esc(S.staff[r.c].dept)}</div></td><td data-l="Plan">${r.ps.length?r.ps.map(p=>`<button class="linkb" data-plan="${esc(p.uid+'__'+p.pid)}">${esc(p.cls)} · ${esc(p.subject)}: ${esc(p.topic)}</button><div class="note" style="margin-top:0">${esc(stamp(p))}</div>`).join(''):'<span class="muted">None</span>'}</td><td data-l="Status">${r.ps.length?r.ps.map(pill).join('<br>'):none}</td></tr>`).join('')}</tbody></table></div><p class="note">The buttons above are the school days of that week, with how many teachers have a plan for each. Not expected to submit plans: administration staff (Xaaji, Ahmed, Fuaad)${noPlanNames().length?', and '+esc(noPlanNames().join(', ')):''}. Click a plan to read it${RO?'':' and approve it or send it back'}.</p>`+rule;
}
function lessonForm(d){
  const t=todayISO();const [eDoc,ePid]=(S.editPlan||'').split('__');const ed=S.editPlan?S.lessons[eDoc]?.plans?.[ePid]:null;
  const my=allPlans().filter(p=>S.role.editor?p.by===S.uid:p.uid===S.me).sort((a,b)=>String(planDay(b)).localeCompare(String(planDay(a)))||String(b.at||'').localeCompare(String(a.at||''))).slice(0,20);
  const own=S.role.editor;const def=ed?planDay(ed):(planWhyNot(d)?nextSchool(t):d);
  return `<div class="grid2"><section class="panel"><h2 style="margin-top:0">${ed?'Edit lesson plan':own?'Type a plan for a teacher':'Send a lesson plan'}</h2>${own&&!ed?'<p class="note">For a teacher who gave a plan on paper or by WhatsApp. It counts for the teacher you choose. Teachers with their own account send plans themselves.</p>':''}<form id="lpform">
  <p>${own?meSelect('lpme',ed?.staff||'',true):meSelect('lpme',ed?.staff)}</p>
  <p><label>Lesson day<br><input type="date" id="lpd" required min="${t}" value="${esc(def)}"></label></p><p class="note" style="margin-top:-8px">Today or a later school day. Once the day is over, a plan for it can no longer be sent or changed.</p>
  <p style="display:flex;gap:8px;flex-wrap:wrap"><label>Class<br><select id="lpc" required>${classes().map(k=>`<option${(ed?.cls||'')===k?' selected':''}>${esc(k)}</option>`).join('')}</select></label><label>Subject<br><input id="lps" required maxlength="60" value="${esc(ed?.subject||'')}"></label></p>
  <p><label>Unit or chapter<br><input id="lpu" maxlength="120" style="width:100%" value="${esc(ed?.unit||'')}" placeholder="e.g. Unit 3: Fractions"></label></p>
  <p><label>Topic<br><input id="lpt" required maxlength="120" style="width:100%" list="lptl" value="${esc(ed?.topic||'')}"></label><datalist id="lptl">${topicOpts(ed?.cls||classes()[0],ed?.subject||'')}</datalist></p>
  <p><label>Where this lesson is in the topic<br><select id="lpg" required><option value="">Choose</option>${Object.entries(PROG).map(([k,l])=>`<option value="${k}"${ed?.progress===k?' selected':''}>${l}</option>`).join('')}</select></label></p>
  <p><label>Learning objectives<br><textarea id="lpo" required maxlength="1500">${esc(ed?.objectives||'')}</textarea></label></p>
  <p><label>Activities (starter, main, plenary)<br><textarea id="lpa" required maxlength="2500">${esc(ed?.activities||'')}</textarea></label></p>
  <p><label>Resources<br><input id="lpr" maxlength="300" style="width:100%" value="${esc(ed?.resources||'')}"></label></p>
  <p><label>Homework or assessment<br><input id="lph" maxlength="300" style="width:100%" value="${esc(ed?.homework||'')}"></label></p>
  <button class="btn red">${ed?'Save changes':'Send plan'}</button> ${ed?'<button type="button" class="linkb" id="lpcancel">Cancel</button>':''} <span id="lpmsg" class="note"></span></form></section>
  <section><h2 style="margin-top:0">${own?'Plans you typed':'My plans'}</h2>${my.length?my.map(p=>{const pd=planDay(p);const over=pd<t;return `<div class="ev"><span class="t" style="font-size:16px">${esc(DOW[dObj(pd).getDay()].slice(0,3))} ${esc(short(pd))}</span><div><b>${own?esc(S.staff[p.staff]?.short||'')+' · ':''}${esc(p.cls)} · ${esc(p.subject)}</b><div>${esc(p.topic)}</div><div class="note">${esc(stamp(p))}</div>${p.ap?.comment?`<div class="note">Principal: ${esc(p.ap.comment)}</div>`:''}${planState(p)==='approved'?'':over?'<div class="note">Day over: this plan can no longer be changed.</div>':`<button class="linkb" data-editplan="${esc(p.uid+'__'+p.pid)}">Edit</button>`}</div>${pill(p)}</div>`}).join(''):(own?'<p class="muted">None yet.</p>':'<p class="muted">You have not sent a plan yet.</p>')}</section></div>`;
}
function planDetail(p){const st=S.staff[p.staff];return `<section class="panel" id="detail"><div class="top"><h2 style="margin:0">${esc(p.cls)} · ${esc(p.subject)}: ${esc(p.topic)}</h2><button class="linkb" id="closePlan">Close</button></div>
  <p class="note">${esc(st?.short||'Unknown teacher')} · ${p.date?'for '+esc(fmt(p.date)):'week of '+esc(fmt(p.week))} · ${esc(stamp(p))} ${pill(p)}</p>
  ${p.unit||p.progress?`<p class="note" style="margin-top:0">${p.unit?'Unit: '+esc(p.unit):''}${p.unit&&p.progress?' · ':''}${p.progress?esc(PROG[p.progress]||''):''}</p>`:''}<h3>Learning objectives</h3><p style="white-space:pre-wrap">${esc(p.objectives)}</p><h3>Activities</h3><p style="white-space:pre-wrap">${esc(p.activities)}</p>${p.resources?`<h3>Resources</h3><p>${esc(p.resources)}</p>`:''}${p.homework?`<h3>Homework or assessment</h3><p>${esc(p.homework)}</p>`:''}${p.ap?.comment?`<h3>Principal's comment</h3><p>${esc(p.ap.comment)}</p>`:''}
  ${S.role.owner&&!RO?`<form id="apform" data-key="${esc(p.uid+'__'+p.pid)}"><label class="note" for="apc">Comment for the teacher</label><textarea id="apc" maxlength="800">${esc(p.ap?.comment||'')}</textarea><p><button class="btn red" data-ap="approved">Approve</button> <button class="btn" data-ap="returned">Send back</button> <span id="apmsg" class="note"></span></p></form>`:''}</section>`}

function coverage(){
  const g={};
  allPlans().filter(p=>p.topic&&planDay(p)).forEach(p=>{const k=norm(p.cls)+'|'+norm(p.subject);(g[k]=g[k]||{cls:p.cls||'',subject:p.subject||'',plans:[]}).plans.push(p)});
  return Object.values(g).map(x=>{
    x.plans.sort((a,b)=>String(planDay(a)).localeCompare(String(planDay(b)))||String(a.at||'').localeCompare(String(b.at||'')));
    const tp={},order=[];
    x.plans.forEach(p=>{const k=norm(p.topic),d=planDay(p);if(!tp[k]){tp[k]={topic:p.topic,unit:p.unit||'',first:d,last:d,days:new Set(),done:null};order.push(k)}const t=tp[k];if(d>t.last)t.last=d;t.days.add(d);if(p.unit)t.unit=p.unit;if(p.progress==='finish'&&(!t.done||d<t.done))t.done=d});
    const topics=order.map(k=>tp[k]);const fin=topics.filter(t=>t.done);
    const cur=curFor(x.cls,x.subject);let pos=null;
    if(cur&&(cur.topics||[]).length){const list=cur.topics.map(norm);const fs=new Set(fin.map(t=>norm(t.topic)));pos={total:list.length,done:list.filter(t=>fs.has(t)).length,next:cur.topics.find((t,i)=>!fs.has(list[i])),off:topics.filter(t=>!list.includes(norm(t.topic))).length}}
    const staff=[...new Set(x.plans.map(p=>p.staff))].map(c=>S.staff[c]?.short||c).join(', ');
    return {...x,topics,fin,now:topics.filter(t=>!t.done).slice(-1)[0],pos,staff,lessons:new Set(x.plans.map(planDay)).size};
  }).sort((a,b)=>((CLASS_ORDER.indexOf(a.cls)+99)%99)-((CLASS_ORDER.indexOf(b.cls)+99)%99)||a.subject.localeCompare(b.subject));
}
const avgLessons=x=>x.fin.length?(x.fin.reduce((s,t)=>s+t.days.size,0)/x.fin.length).toFixed(1):null;
function vCoverage(){
  const cv=coverage();if(!cv.length)return '<p class="muted">No lesson plans with topics yet. Coverage appears here once teachers send daily plans.</p>';
  const t0=todayISO();
  return cv.map(x=>`<section class="notecard"><h3 style="margin-top:4px">${esc(x.cls)} · ${esc(x.subject)} <span class="muted" style="font-weight:400">· ${esc(x.staff)}</span></h3>
  <p class="note" style="margin-top:0">${x.fin.length} topic${x.fin.length===1?'':'s'} finished${avgLessons(x)?` (${avgLessons(x)} lessons each on average)`:''} · ${x.lessons} lesson day${x.lessons===1?'':'s'} planned${x.now?` · now on <b>${esc(x.now.topic)}</b>, ${x.now.days.size} lesson${x.now.days.size===1?'':'s'} so far`:''}</p>
  ${x.pos?`<div class="brow"><span>Curriculum</span><div class="kbar" style="width:${x.pos.done/x.pos.total*100}%"></div><span class="n" style="text-align:right">${x.pos.done}/${x.pos.total}</span></div><p class="note" style="margin-top:0">${Math.round(x.pos.done/x.pos.total*100)}% of the curriculum topics finished${x.pos.next?` · next in the curriculum: ${esc(x.pos.next)}`:' · curriculum complete'}${x.pos.off?` · ${x.pos.off} topic${x.pos.off===1?'':'s'} not found in the curriculum list`:''}</p>`:'<p class="note" style="margin-top:0">The curriculum for this class and subject is not loaded yet, so progress shows topics finished only.</p>'}
  <div class="scroll"><table class="stack"><thead><tr><th>Topic</th><th>Unit</th><th>Started</th><th>Finished</th><th class="n">Lessons</th><th class="n">School days</th></tr></thead><tbody>${x.topics.map(t=>`<tr><td data-l="Topic"><b>${esc(t.topic)}</b></td><td data-l="Unit">${t.unit?esc(t.unit):'<span class="muted">–</span>'}</td><td data-l="Started">${esc(short(t.first))}</td><td data-l="Finished">${t.done?esc(short(t.done)):'<span class="pill wait">In progress</span>'}</td><td data-l="Lessons" class="n">${t.days.size}</td><td data-l="School days" class="n">${schoolDaysBetween(t.first,t.done||(t.last>t0?t.last:t0))}</td></tr>`).join('')}</tbody></table></div></section>`).join('')+'<p class="note">A topic counts as finished on the day a teacher marks a plan "Finishing the topic". Lessons = days with a plan for that topic. School days = Saturday to Thursday from the first plan to the finish, or to today while still in progress.</p>';
}
function vMessages(){
  if(!S.uid)return empty('Sign in to see messages from the principal.');
  if(S.role.owner)return ownerMessages();
  const w=S.me;const ms=myMsgs();const seen=S.seenAtOpen||'';
  const pick='';
  return `<h2 style="margin-top:6px">Messages from the principal</h2>${w?'':'<div class="msg">Your account is not linked to a teacher name yet. Ask the principal to link it on the People page.</div>'}${pick}
  ${ms.length?ms.map(m=>`<div class="notecard">${String(m.at)>seen?'<span class="pill late">New</span> ':''}<span class="pill ${m.kind==='note'?'ok':'wait'}">${esc(KIND[m.kind]||'Message')}</span> <span class="muted">${esc(when(m.at))}</span>${m.resolved?' <span class="pill ok">Done</span>':''}<div style="white-space:pre-wrap;margin-top:4px">${esc(m.text)}</div><div class="note">${m.by==='principal'?'From the principal':'Sent on behalf of the principal'}</div></div>`).join(''):'<p class="muted">No messages yet.</p>'}`;
}
function ownerMessages(){
  const reg=msgCodes().map(c=>({c,u:uidOf(c)}));const all=[];
  Object.entries(S.messages).forEach(([u,d])=>Object.entries(d.items||{}).forEach(([id,m])=>all.push({u,id,staff:d.staff,...m})));all.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  const notReg=reg.filter(r=>!r.u).map(r=>S.staff[r.c].short);
  return `<div class="grid2"><section><h2 style="margin-top:6px">Messages to teachers</h2>${all.slice(0,60).map(m=>{const read=String(S.seen[m.u]?.at||'')>=String(m.at);return `<div class="notecard"><b>${esc(S.staff[m.staff]?.short||'Teacher')}</b> <span class="pill ${m.kind==='note'?'ok':'wait'}">${esc(KIND[m.kind]||'Message')}</span> <span class="muted">${esc(when(m.at))} · ${read?'Read':'Not read yet'}</span>${m.resolved?' <span class="pill ok">Done</span>':''}<div style="white-space:pre-wrap;margin-top:4px">${esc(m.text)}</div><div class="note">${m.by==='principal'?'Written by you':'Sent automatically on your behalf'}</div></div>`}).join('')||'<p class="muted">No messages sent yet.</p>'}</section>
  <aside class="panel"><h2 style="margin-top:0">Write to a teacher</h2><form id="msgform"><p><label>Teacher<br><select id="msgto" required><option value="">Choose the teacher</option>${reg.filter(r=>r.u).map(r=>`<option value="${esc(r.u)}" data-c="${esc(r.c)}">${esc(S.staff[r.c].short)}</option>`).join('')}</select></label></p><p><label>Message<br><textarea id="msgt" required maxlength="1500"></textarea></label></p><button class="btn red">Send</button> <span id="msgmsg" class="note"></span></form>
  <p class="note">Each teacher sees only their own messages, in the Messages tab of this app, the next time they open it. Nothing goes to their phones.</p>${notReg.length?`<p class="note">Not set up yet, so they cannot receive messages: ${esc(notReg.join(', '))}. Each needs to create an account in this app; then link it to their name on the People page.</p>`:''}</aside></div>`;
}
function studentOpts(cls){return students().filter(s=>s.cls===cls).sort((a,b)=>a.name.localeCompare(b.name)).map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
function vBehaviour(){
  const [from,to]=periodRange();const notes=allNotes().filter(n=>n.date>=from&&n.date<=to).sort((a,b)=>(b.date+(b.at||'')).localeCompare(a.date+(a.at||'')));
  const pos=notes.filter(n=>n.kind==='positive'),con=notes.filter(n=>n.kind==='concern');
  const cnt={};con.forEach(n=>{cnt[n.sid||n.name]=cnt[n.sid||n.name]||{n:n.name,cls:n.cls,c:0};cnt[n.sid||n.name].c++});const top=Object.values(cnt).sort((a,b)=>b.c-a.c).slice(0,8);const mx=top[0]?.c||1;
  const cls0=S.bhClass||classes()[0]||'';
  const form=cantWrite('log behaviour')||`<section class="panel"><h2 style="margin-top:0">${S.role.editor?'Log behaviour for a teacher':'Log behaviour'}</h2><form id="bhform"><p>${S.role.editor?meSelect('bhme','',true):meSelect('bhme')}</p>${S.role.editor?'<p class="note">For a teacher who gave the note on paper or by WhatsApp. It is saved under the teacher you choose.</p>':''}
  <p style="display:flex;gap:8px;flex-wrap:wrap"><label>Date<br><input type="date" id="bhd" value="${iso(new Date())}" required></label><label>Class<br><select id="bhc">${classes().map(k=>`<option${k===cls0?' selected':''}>${esc(k)}</option>`).join('')}</select></label></p>
  <p><label>Student<br><select id="bhs" required>${studentOpts(cls0)}</select></label></p>
  <p><span class="radio"><input type="radio" name="bhk" id="bhk1" value="positive" checked><label for="bhk1">Positive</label></span><span class="radio"><input type="radio" name="bhk" id="bhk2" value="concern"><label for="bhk2">Concern</label></span></p>
  <p><label>Type<br><select id="bht">${BEH_CATS.positive.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label></p>
  <p><label>What happened<br><textarea id="bhx" required maxlength="1000"></textarea></label></p>
  <p><label>Action taken<br><input id="bha" maxlength="300" style="width:100%" placeholder="e.g. spoke to the student, called the parent"></label></p>
  <button class="btn red">Save note</button> <span id="bhmsg" class="note"></span></form>${students().length?'':'<p class="note">The student list has not loaded yet.</p>'}</section>`;
  if(T()){const mine=allNotes().filter(n=>n.uid===S.me).sort((a,b)=>(b.date+(b.at||'')).localeCompare(a.date+(a.at||'')));
    return `<div class="grid2"><section><h2 style="margin-top:6px">My behaviour notes</h2>${mine.slice(0,40).map(n=>`<div class="notecard"><span class="pill ${n.kind==='positive'?'ok':'late'}">${n.kind==='positive'?'Positive':'Concern'}</span> <b>${esc(n.name)}</b> <span class="muted">${esc(n.cls)} · ${esc(short(n.date))}</span><div>${esc(n.category)}: ${esc(n.text)}</div>${n.action?`<div class="note">Action: ${esc(n.action)}</div>`:''}</div>`).join('')||'<p class="muted">You have not logged any notes yet.</p>'}<p class="note">Only the principal sees all behaviour notes. You see the notes you logged.</p></section>${form}</div>`}
  return periodPick()+`<h2 style="margin-top:6px">${notes.length} behaviour note${notes.length===1?'':'s'} · ${pos.length} positive, ${con.length} concern${con.length===1?'':'s'}</h2><div class="grid2"><section>${top.length?`<h2>Most concerns</h2>${top.map(x=>`<div class="brow"><span>${esc(x.n)}<div class="note">${esc(x.cls)}</div></span><div class="bar r" style="width:${x.c/mx*100}%"></div><span class="n" style="text-align:right">${x.c}</span></div>`).join('')}`:''}
  <h2>Latest notes</h2>${notes.slice(0,30).map(n=>`<div class="notecard"><span class="pill ${n.kind==='positive'?'ok':'late'}">${n.kind==='positive'?'Positive':'Concern'}</span> <b>${esc(n.name)}</b> <span class="muted">${esc(n.cls)} · ${esc(short(n.date))}</span><div>${esc(n.category)}: ${esc(n.text)}</div>${n.action?`<div class="note">Action: ${esc(n.action)}</div>`:''}<div class="note">By ${esc(S.staff[n.staff]?.short||'a teacher')}</div></div>`).join('')||'<p class="muted">No notes in this period yet.</p>'}</section>${form}</div>`;
}

function kpiW(){return Object.assign({punct:40,plans:30,approved:15,review:15},S.kpi.settings?.w||{})}
function kpiRows(){
  const codes=teacherCodes();const {ds,out}=stats(codes);const t=iso(new Date());
  const from=ds[0]||t,to=ds.length?ds[ds.length-1]:t;const plans=allPlans();const launch=plans.map(planDay).filter(Boolean).sort()[0];
  const pdays=launch?ds.filter(d=>d>=launch):[];
  const W=kpiW();const notes=allNotes();
  return codes.map(c=>{const o=out[c];const m={};
    if(o.days)m.punct=(o.days-o.late)/o.days*100;
    if(planCodes().includes(c)&&pdays.length){const got=new Set(plans.filter(p=>p.staff===c&&pdays.includes(planDay(p))).map(planDay));m.plans=got.size/pdays.length*100}
    const rv=plans.filter(p=>p.staff===c&&pdays.includes(planDay(p))&&['approved','returned'].includes(planState(p)));if(rv.length)m.approved=rv.filter(p=>planState(p)==='approved').length/rv.length*100;
    const rs=Object.values(S.reviews).filter(r=>r.c===c&&r.date>=from&&r.date<=to);if(rs.length)m.review=rs.reduce((s,r)=>s+(r.rating||0),0)/rs.length*20;
    let sw=0,sv=0;Object.keys(W).forEach(k=>{if(m[k]!=null&&W[k]>0){sw+=W[k];sv+=W[k]*m[k]}});
    return {c,m,score:sw?sv/sw:null,beh:notes.filter(n=>n.staff===c&&n.date>=from&&n.date<=to).length}}).sort((a,b)=>(b.score??-1)-(a.score??-1));
}
const pct=v=>v==null?'<span class="muted">–</span>':Math.round(v)+'%';
function kpiTable(rows){return `<div class="scroll"><table class="stack"><thead><tr><th>Teacher</th><th>Score</th><th class="n">On time</th><th class="n">Plans in</th><th class="n">Plans approved</th><th class="n">Your review</th><th class="n">Behaviour notes</th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="Teacher"><b>${esc(S.staff[r.c].short)}</b><div class="note">${esc(S.staff[r.c].dept)}</div></td><td data-l="Score" style="min-width:9em">${r.score==null?'<span class="muted">No data</span>':`<b>${Math.round(r.score)}</b><div class="kbar" style="width:${r.score}%"></div>`}</td><td data-l="On time" class="n">${pct(r.m.punct)}</td><td data-l="Plans in" class="n">${pct(r.m.plans)}</td><td data-l="Plans approved" class="n">${pct(r.m.approved)}</td><td data-l="Your review" class="n">${r.m.review==null?'<span class="muted">–</span>':(r.m.review/20).toFixed(1)+' ★'}</td><td data-l="Behaviour notes" class="n">${r.beh}</td></tr>`).join('')}</tbody></table></div>`}
function vKpi(){
  const W=kpiW();const rows=kpiRows();
  return periodPick()+`<h2 style="margin-top:6px">Teacher KPI, highest score first</h2>${kpiTable(rows)}
  <p class="note">Score out of 100 from the weighted measures below. A measure with no data yet (for example no lesson plans submitted by anyone, or no review written) is left out of that teacher's score rather than counted as zero. Behaviour notes are shown for information and not scored.</p>
  <section class="panel"><h2 style="margin-top:0">Weights (suggested, change them)</h2><form id="kpiform"><div class="w4">${[['punct','On time (arrival)'],['plans','Days with a lesson plan'],['approved','Plans approved'],['review','Your review stars']].map(([k,l])=>`<label class="note">${l}<input type="number" min="0" max="100" id="kw_${k}" value="${W[k]}"></label>`).join('')}</div><p><button class="btn red">Save weights</button> <span id="kpimsg" class="note"></span></p></form><p class="note">Only you can see this page.</p></section>`;
}
function vReport(){
  const codes=teacherCodes(),bus=codesWhere(p=>p.dept==='Bus');const {ds,out}=stats([...codes,...bus]);
  if(!ds.length)return periodPick()+empty('No attendance recorded in this period.');
  const from=ds[0],to=ds[ds.length-1];let tot=0,late=0;[...codes,...bus].forEach(c=>{tot+=out[c].days;late+=out[c].late});
  const worst=codes.map(c=>({c,...out[c]})).filter(x=>x.days).sort((a,b)=>b.minLate-a.minLate).slice(0,6);const mw=worst[0]?.minLate||1;
  const plans=allPlans().filter(p=>planDay(p)>=from&&planDay(p)<=to);const plaunch=allPlans().map(planDay).filter(Boolean).sort()[0];const waiting=plans.filter(p=>['wait','resub'].includes(planState(p))).length;
  const nD=Math.max(1,ds.filter(d=>!plaunch||d>=plaunch).length);
  const notes=allNotes().filter(n=>n.date>=from&&n.date<=to);const pos=notes.filter(n=>n.kind==='positive').length;
  const cc={};notes.filter(n=>n.kind==='concern').forEach(n=>{const k=n.sid||n.name;cc[k]=cc[k]||{n:n.name,cls:n.cls,c:0};cc[k].c++});const topC=Object.values(cc).sort((a,b)=>b.c-a.c).slice(0,5);
  const AB=absMap();const ad=Object.keys(AB).filter(d=>d>=from&&d<=to);const ac={};let at=0;ad.forEach(d=>(AB[d].students||[]).forEach(s=>{at++;const k=s.toLowerCase();ac[k]=ac[k]||{n:s,c:0};ac[k].c++}));const topA=Object.values(ac).sort((a,b)=>b.c-a.c).slice(0,6);
  const kp=kpiRows();const cov=coverage();
  return periodPick()+`<h2 style="margin-top:6px">Full report · ${esc(fmt(from))} to ${esc(fmt(to))}</h2>
  <div class="tally"><div class="late"><span class="big">${tot?Math.round(late/tot*100):0}%</span><small>Staff arrivals late (${late} of ${tot})</small></div><div><span class="big">${plans.length}</span><small>Lesson plans in${waiting?` · ${waiting} waiting for you`:''}</small></div><div><span class="big">${notes.length}</span><small>Behaviour notes · ${pos} positive</small></div><div><span class="big">${at}</span><small>Student absences over ${ad.length} days</small></div></div>
  <div class="grid2"><section><h2>1. Staff arrival: most minutes late</h2>${worst.map(x=>`<div class="brow"><span>${esc(S.staff[x.c].short)}</span><div class="bar r" style="width:${x.minLate/mw*100}%"></div><span class="n" style="text-align:right">${x.minLate} min</span></div><div class="note" style="margin:-4px 0 6px">late ${x.late} of ${x.days} days · average ${hm(x.sum/x.days)}</div>`).join('')}<p class="note">Buses late: ${bus.map(c=>`${esc(S.staff[c].short)} ${out[c].late}/${out[c].days}`).join(' · ')}</p>
  <h2>2. Lesson plans</h2>${planCodes().map(c=>{const n=new Set(plans.filter(p=>p.staff===c&&ds.includes(planDay(p))).map(planDay)).size;return `<div class="brow"><span>${esc(S.staff[c].short)}</span><div class="kbar" style="width:${Math.min(100,n/nD*100)}%"></div><span class="n" style="text-align:right">${n} of ${nD} days</span></div>`}).join('')}</section>
  <section><h2>3. Student behaviour</h2><p>${pos} positive notes and ${notes.length-pos} concerns.</p>${topC.length?topC.map(x=>`<div class="brow"><span>${esc(x.n)}<div class="note">${esc(x.cls)}</div></span><div class="bar r" style="width:${x.c/topC[0].c*100}%"></div><span class="n" style="text-align:right">${x.c}</span></div>`).join(''):'<p class="muted">No concerns logged.</p>'}
  <h2>4. Absenteeism</h2><p>${at} absences on ${ad.length} days, about ${ad.length?(at/ad.length).toFixed(1):0} a day.</p>${topA.map(x=>`<div class="brow"><span>${esc(x.n)}</span><div class="bar" style="width:${x.c/topA[0].c*100}%"></div><span class="n" style="text-align:right">${x.c} days</span></div>`).join('')}
  <h2>5. Teacher KPI</h2>${kp.slice(0,15).map(r=>`<div class="brow"><span>${esc(S.staff[r.c].short)}</span><div class="kbar" style="width:${r.score??0}%"></div><span class="n" style="text-align:right">${r.score==null?'–':Math.round(r.score)}</span></div>`).join('')}
  <h2>6. Curriculum coverage</h2>${cov.length?cov.map(x=>`<div class="brow"><span>${esc(x.cls)} · ${esc(x.subject)}</span><div class="kbar" style="width:${x.pos?x.pos.done/x.pos.total*100:0}%"></div><span class="n" style="text-align:right">${x.pos?x.pos.done+'/'+x.pos.total:x.fin.length+' done'}</span></div><div class="note" style="margin:-4px 0 6px">${x.now?'now on '+esc(x.now.topic)+' · ':''}${x.fin.length} topic${x.fin.length===1?'':'s'} finished${avgLessons(x)?', '+avgLessons(x)+' lessons each on average':''}</div>`).join('')+'<p class="note">Topic by topic detail: Lesson plans tab, Curriculum coverage.</p>':'<p class="muted">No topics in lesson plans yet.</p>'}</section></div>`;
}
function empty(t){return `<div class="msg">${esc(t)}</div>`}

function render(){
  if(S.gate){document.querySelectorAll('#tabs button').forEach(b=>{b.hidden=true});['#prev','#daysel','#next'].forEach(s=>{$(s).hidden=true});$('#view').innerHTML=S.gate;return}
  const vis=v=>ALLOWED.includes(v)&&S.rolesKnown;const tch=S.rname==='teacher';['#prev','#daysel','#next'].forEach(s=>{$(s).hidden=tch||!S.rname});$('#foot').hidden=tch;$('#tabs').hidden=ALLOWED.length<2;
  document.querySelectorAll('#tabs button').forEach(b=>{b.hidden=!vis(b.dataset.v)});
  if(!ALLOWED.includes(S.view))S.view=ALLOWED[0];
  if(S.rolesKnown&&!vis(S.view)){const f=ALLOWED.find(vis);if(f)S.view=f}

  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===S.view));
  if(S.dirty)return;
  const ds=sortedDays();const sel=$('#daysel');if(!sel)return;
  if(ds.length&&!S.days[S.day])S.day=ds[ds.length-1];
  sel.innerHTML=ds.slice().reverse().map(d=>`<option value="${d}"${d===S.day?' selected':''}>${esc(fmt(d))}</option>`).join('');
  $('#prev').disabled=!ds.length||ds.indexOf(S.day)<=0;$('#next').disabled=!ds.length||ds.indexOf(S.day)>=ds.length-1;
  const v=$('#view');
  if(S.err){v.innerHTML=empty(S.err);return}
  if(!S.loaded.days){v.innerHTML='<p class="muted">Loading the attendance records…</p>';return}
  const fn={people:vPeople,homework:vHomework,today:vToday,entry:vEntry,staff:vStaff,buses:vBuses,lessons:vLessons,behaviour:vBehaviour,students:vStudents,calendar:vCalendar,messages:vMessages,kpi:vKpi,reviews:vReviews,report:vReport}[S.view];
  if(ROLE_TABS[S.view]&&!S.role[ROLE_TABS[S.view]]){v.innerHTML='<p class="muted">Checking your access…</p>';return}
  try{v.innerHTML=fn()}catch(err){v.innerHTML=empty('This section could not be shown ('+err.message+').')}
  if(S.view==='today'&&$('#board'))drawBoard($('#board'),dayRows(S.day));
  const last=ds[ds.length-1];$('#subline').textContent=SUBL[S.rname]?SUBL[S.rname]:last?`Latest list: ${fmt(last)} · ${ds.length} school days since 3 Oct`:'Arrivals from the MDR group lists';
  const st=$('#stars');if(st){let r=S.rating||0;const paint=()=>st.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.s<=r));paint();st.onclick=e=>{const b=e.target.closest('button');if(b){r=S.rating=+b.dataset.s;paint()}}}
  const mb=document.querySelector('#tabs button[data-v="messages"]');if(mb){const n=S.role.owner?0:unread();mb.textContent='Messages'+(n?' ('+n+')':'')}
  if(S.view==='messages'&&S.uid&&!S.role.owner&&S.loaded.messages&&S.loaded.seen){if(S.seenAtOpen==null){S.seenAtOpen=String(S.seen[S.me]?.at||'');render();return}if(unread()&&!S.seenBusy){S.seenBusy=true;S.db.collection('seen').doc(S.me).set({at:new Date().toISOString()}).catch(()=>{S.seenBusy=false})}}
  names();
}
async function names(){
  return;

}

document.addEventListener('input',e=>{if(e.target.closest('#view form')&&!e.target.closest('form.row'))S.dirty=true});
document.addEventListener('click',async e=>{
  const t=e.target.closest('#tabs button');if(t){S.dirty=false;S.seenAtOpen=null;S.seenBusy=false;S.view=t.dataset.v;S.person=null;S.plan=null;S.editPlan=null;try{history.replaceState(null,'','#'+S.view)}catch(_){}render();return}
  const pdb=e.target.closest('[data-pday]');if(pdb){S.dirty=false;S.pday=pdb.dataset.pday;S.plan=null;render();return}
  const lv=e.target.closest('[data-lpview]');if(lv){S.dirty=false;S.lpView=lv.dataset.lpview;S.plan=null;render();return}
  const pl=e.target.closest('[data-plan]');if(pl){S.dirty=false;S.plan=pl.dataset.plan;render();$('#detail')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(e.target.id==='closePlan'){S.dirty=false;S.plan=null;render();return}
  const ep=e.target.closest('[data-editplan]');if(ep){S.dirty=false;S.editPlan=ep.dataset.editplan;const [eDoc,ePid]=S.editPlan.split('__');const p=S.lessons[eDoc]?.plans?.[ePid];if(p)S.pday=planDay(p);render();$('#lpform')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(e.target.id==='lpcancel'){S.dirty=false;S.editPlan=null;render();return}
  const pr=e.target.closest('[data-person]');if(pr){S.person=pr.dataset.person;render();const d=$('#detail');if(d)d.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(e.target.id==='closeP'){S.person=null;render();return}
  const rb=e.target.closest('[data-reason]');if(rb){const key=rb.dataset.reason;const cell=rb.parentElement;if(cell.querySelector('.reason'))return;const f=document.createElement('form');f.className='reason';f.innerHTML=`<input maxlength="200" placeholder="Reason, e.g. traffic, permission given" value="${esc(S.notes[key]?.text||'')}"><button class="btn">Save</button>`;cell.appendChild(f);f.querySelector('input').focus();
    f.onsubmit=async ev=>{ev.preventDefault();const text=f.querySelector('input').value.trim();if(!S.db)return;const [d,c]=key.split('_');try{if(text)await S.db.collection('notes').doc(key).set({date:d,c,text,by:S.uid||null,at:new Date().toISOString()});else await S.db.collection('notes').doc(key).delete();S.dirty=false;render()}catch(err){f.insertAdjacentHTML('beforeend','<span class="note redt">Not saved: you may only have view access.</span>')}};return}
});
document.addEventListener('change',e=>{
  if(e.target.id==='absday'){S.day=e.target.value;render();return}
  if(e.target.id==='daysel'){S.day=e.target.value;render()}
  if(e.target.id==='period'){S.period=e.target.value;render()}
  if(e.target.id==='rvp'){S.person=e.target.value;render()}
  if(e.target.id==='entd'&&e.target.value){S.dirty=false;S.entryDate=e.target.value;render()}
  if(e.target.id==='pday'&&e.target.value){S.dirty=false;S.pday=e.target.value;S.plan=null;render()}
  if(e.target.id==='bhc'){S.bhClass=e.target.value;const s=$('#bhs');if(s)s.innerHTML=studentOpts(e.target.value)}
  if(['lpc','lps'].includes(e.target.id)){const dl=$('#lptl');if(dl&&$('#lpc')&&$('#lps'))dl.innerHTML=topicOpts($('#lpc').value,$('#lps').value)}
  if(e.target.name==='bhk'){const t=$('#bht');if(t)t.innerHTML=BEH_CATS[e.target.value].map(c=>`<option>${esc(c)}</option>`).join('')}
});
$('#prev').onclick=()=>{const ds=sortedDays();const i=ds.indexOf(S.day);if(i>0){S.day=ds[i-1];render()}};
$('#next').onclick=()=>{const ds=sortedDays();const i=ds.indexOf(S.day);if(i<ds.length-1){S.day=ds[i+1];render()}};

const done=(id,msg)=>{S.dirty=false;render();const m=$(id);if(m)m.textContent=msg};
const fail=(id,err)=>{const m=$(id);if(m)m.textContent='Not saved'+(err&&err.code?' ('+err.code+')':'')+'. You may not have permission for this.'};
document.addEventListener('submit',async e=>{
  if(e.target.id==='lpform'){e.preventDefault();if(!S.db||!S.uid)return;const me=S.role.editor?$('#lpme').value:S.me;if(!me){$('#lpmsg').textContent=S.role.editor?'Choose the teacher first.':'Your account is not linked to a teacher name yet.';return}
    const date=$('#lpd').value;const why=planWhyNot(date);if(why){$('#lpmsg').textContent=why;return}
    const [eDoc,ePid]=(S.editPlan||'').split('__');const mine=S.lessons[me]||{};const plans={...(mine.plans||{})};const pid=(S.editPlan&&eDoc===me)?ePid:('p'+Date.now().toString(36));const old=plans[pid]||{};
    if(S.editPlan&&planDay(old)&&planDay(old)<todayISO()){$('#lpmsg').textContent='This plan\'s day is over, so it can no longer be changed.';return}
    plans[pid]={date,week:weekOf(date),staff:me,cls:$('#lpc').value,subject:$('#lps').value.trim(),topic:$('#lpt').value.trim(),unit:$('#lpu').value.trim(),progress:$('#lpg').value,objectives:$('#lpo').value.trim(),activities:$('#lpa').value.trim(),resources:$('#lpr').value.trim(),homework:$('#lph').value.trim(),by:S.uid,sent:old.sent||old.at||new Date().toISOString(),at:new Date().toISOString()};
    try{await S.db.collection('lessons').doc(me).set({staff:me,plans});if(S.editPlan&&eDoc!==me&&S.lessons[eDoc]?.plans?.[ePid]){const op={...S.lessons[eDoc].plans};delete op[ePid];await S.db.collection('lessons').doc(eDoc).set({staff:eDoc,plans:op})}S.editPlan=null;S.pday=date;done('#lpmsg',S.role.owner?'Saved for '+(S.staff[me]?.short||'the teacher')+'. Approve it in the table below.':S.role.editor?'Saved for '+(S.staff[me]?.short||'the teacher')+'. The principal will review it.':'Sent to the principal for '+fmt(date)+'.')}catch(err){fail('#lpmsg',err)}return}
  if(e.target.id==='msgform'){e.preventDefault();const u=$('#msgto').value,t=$('#msgt').value.trim();if(!u||!t||!S.db)return;const c=$('#msgto').selectedOptions[0]?.dataset.c;const cur=S.messages[u]||{};const items={...(cur.items||{})};items['p'+Date.now().toString(36)]={text:t,kind:'note',by:'principal',date:todayISO(),at:new Date().toISOString()};
    try{await S.db.collection('messages').doc(u).set({staff:cur.staff||c,items});done('#msgmsg','Sent.')}catch(err){fail('#msgmsg',err)}return}

  if(e.target.id==='apform'){e.preventDefault();const st=e.submitter?.dataset.ap;if(!st||!S.db)return;const key=e.target.dataset.key;const comment=$('#apc').value.trim();
    if(st==='returned'&&!comment){$('#apmsg').textContent='Add a comment so the teacher knows what to change.';return}
    const [auid,apid]=key.split('__');const cur={...(S.approvals[auid]||{})};cur[apid]={status:st,comment,at:new Date().toISOString()};
    try{await S.db.collection('approvals').doc(auid).set(cur);done('#apmsg',st==='approved'?'Approved.':'Sent back to the teacher.')}catch(err){fail('#apmsg',err)}return}
  if(e.target.id==='bhform'){e.preventDefault();if(!S.db||!S.uid)return;const me=S.role.editor?$('#bhme').value:S.me;const sid=$('#bhs').value;if(!me||!sid){$('#bhmsg').textContent='Choose your name and the student.';return}
    const stu=students().find(s=>s.id===sid);const mine=S.behaviour[me]||{};const notes={...(mine.notes||{})};
    notes['n'+Date.now().toString(36)]={staff:me,date:$('#bhd').value,sid,name:stu?.name||'',cls:stu?.cls||$('#bhc').value,kind:document.querySelector('input[name=bhk]:checked').value,category:$('#bht').value,text:$('#bhx').value.trim(),action:$('#bha').value.trim(),by:S.uid,at:new Date().toISOString()};
    try{await S.db.collection('behaviour').doc(me).set({staff:me,notes});done('#bhmsg',S.role.editor?'Saved for '+(S.staff[me]?.short||'the teacher')+'.':'Saved.')}catch(err){fail('#bhmsg',err)}return}
  if(e.target.id==='kpiform'){e.preventDefault();if(!S.db)return;const w={};['punct','plans','approved','review'].forEach(k=>w[k]=Math.max(0,Math.min(100,+$('#kw_'+k).value||0)));
    try{await S.db.collection('kpi').doc('settings').set({w});done('#kpimsg','Saved.')}catch(err){fail('#kpimsg',err)}return}
  if(e.target.id==='entform'){e.preventDefault();if(!S.db)return;const d=S.entryDate;const ents=[...document.querySelectorAll('#entform input[type=time]')].filter(i=>i.value).map(i=>({c:i.dataset.c,t:i.value.replace(/^0/,'')})).sort((a,b)=>mins(a.t)-mins(b.t));
    const absent=$('#enta').value.split('\n').map(s=>s.trim()).filter(Boolean);const complete=$('#entc').checked;
    if(complete&&!ents.length){$('#entmsg').textContent='Add at least one arrival time first.';return}
    try{await S.db.collection('entries').doc(d).set({date:d,entries:ents,absent,complete,synced:!!S.entries[d]?.synced,source:'Typed by '+(S.myName||'staff'),by:S.uid||null,at:new Date().toISOString()});done('#entmsg','Saved.')}catch(err){$('#entmsg').textContent='Not saved: you may only have view access.'}
    return}
  if(e.target.id==='evform'){e.preventDefault();const t=$('#evt').value.trim(),s=$('#evs').value,en=$('#eve').value||s;if(!t||!s||!S.db)return;if(en<s){$('#evmsg').textContent='The end date is before the start.';return}
    try{await S.db.collection('events').add({title:t,start:s,end:en,kind:$('#evk').value,note:'',by:S.uid||null});done('#evmsg','Saved.')}catch(err){$('#evmsg').textContent='Not saved: you may only have view access.'}}
  if(e.target.id==='rvform'){e.preventDefault();const text=$('#rvt').value.trim(),d=$('#rvd').value;if(!S.rating){$('#rvmsg').textContent='Choose 1 to 5 stars.';return}if(!text||!d||!S.db)return;
    const c=$('#rvp').value;try{await S.db.collection('reviews').add({c,date:d,rating:S.rating,text,by:S.uid||null,at:new Date().toISOString()});S.rating=0;$('#rvt').value='';done('#rvmsg','Saved.')}catch(err){$('#rvmsg').textContent='Not saved: you may only have view access.'}}
});

render();
// ---------- accounts, roles and live data (Firebase) ----------
const OWNERS=(OWNER_EMAILS||[]).map(e=>String(e).toLowerCase().trim());
const ownerEmail=e=>!!e&&OWNERS.includes(String(e).toLowerCase());
const ROLE_LABEL={pending:'Waiting for access',teacher:'Teacher',admin:'Arrivals & absence',owner:'Principal',deputy:'Deputy principal (full access)',disabled:'No access'};
const DATA_COLS=['staff','days','absent','events','notes','entries','lessons','approvals','behaviour','register','curriculum','messages','seen','reviews','kpi','homework'];
let firstHash=(()=>{try{return location.hash.slice(1)}catch(_){return ''}})();
let unsubs=[],curRole='',userUnsub=null,pendingName='';
const stopAll=()=>{unsubs.forEach(f=>{try{f()}catch(e){}});unsubs=[]};
const resetData=()=>{DATA_COLS.forEach(k=>S[k]={});S.users={};S.loaded={};S.plan=null;S.editPlan=null;S.person=null;S.dirty=false};
function fillNames(){Object.entries(S.users).forEach(([u,x])=>{S.names[u]=x.name||x.email||'Staff'});S.names.principal='Principal'}
const subCol=col=>unsubs.push(onSnapshot(collection(fs,col),snap=>{const o={};snap.docs.forEach(d=>{o[d.id]=d.data()});S[col]=o;S.loaded[col]=true;if(col==='users')fillNames();render()},err=>{console.warn(col,err);S.loaded[col]=true;if(col==='days')S.err='Could not load the attendance records ('+(err.code||'error')+').';render()}));
const subDoc=(col,id)=>unsubs.push(onSnapshot(doc(fs,col,id),snap=>{S[col]=snap.exists()?{[id]:snap.data()}:{};S.loaded[col]=true;render()},err=>{console.warn(col,id,err);S.loaded[col]=true;render()}));

function startRole(role,staff){
  const key=role+'|'+(staff||'');if(key===curRole)return;
  curRole=key;stopAll();resetData();S.gate=null;S.err=null;
  S.rname=role;S.me=role==='teacher'?(staff||null):null;
  S.role={owner:role==='owner',editor:role==='owner'||role==='admin'};
  ALLOWED=ROLE_VIEWS[role]||[];S.rolesKnown=true;
  S.seenAtOpen=null;S.seenBusy=false;const h=firstHash;firstHash='';S.view=ALLOWED.includes(h)?h:ALLOWED[0];
  if(role==='owner')[...DATA_COLS,'users'].forEach(subCol);
  else if(role==='admin')['staff','days','absent','events','notes','entries','register'].forEach(subCol);
  else{
    ['staff','register','curriculum'].forEach(subCol);S.loaded.days=true;
    const own=['lessons','approvals','behaviour','messages','seen','homework'];
    if(S.me)own.forEach(c=>subDoc(c,S.me));else own.forEach(c=>{S.loaded[c]=true});
  }
  render();
}
function gate(html){stopAll();curRole='';resetData();S.rname=null;S.me=null;ALLOWED=[];S.rolesKnown=true;S.role={owner:false,editor:false};S.gate=html;render()}

// ---------- sign-in screen ----------
let amode='in';
const AUTH_ERR={'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'No account uses this email. Create an account first.','auth/email-already-in-use':'An account with this email already exists. Sign in instead.','auth/weak-password':'Use a password of at least 6 characters.','auth/invalid-email':'That email address does not look right.','auth/too-many-requests':'Too many tries. Wait a few minutes and try again.','auth/popup-closed-by-user':'The Google window was closed before signing in.','auth/network-request-failed':'No internet connection. Check it and try again.'};
const authErr=e=>AUTH_ERR[e&&e.code]||('Something went wrong'+(e&&e.code?' ('+e.code+')':'')+'.');
function showAuth(on){$('#auth').hidden=!on;$('main').hidden=on;$('#userbar').hidden=on;if(on){$('#tabs').hidden=true;$('#dayswitch').hidden=true}else $('#dayswitch').hidden=false}
function drawAuth(msg=''){
  const up=amode==='up',rs=amode==='reset';
  $('#auth').innerHTML=`<div class="wrap"><section class="panel" style="max-width:440px"><h2 style="margin-top:0">${up?'Create your account':rs?'Reset your password':'Sign in'}</h2>
  <form id="authform">${up?'<p><label>Your name<br><input id="aname" required maxlength="60" style="width:100%" placeholder="e.g. Ustaad Cynthia" autocomplete="name"></label></p>':''}
  <p><label>Email<br><input id="aemail" type="email" required autocomplete="email" style="width:100%"></label></p>
  ${rs?'':`<p><label>Password<br><input id="apass" type="password" required minlength="6" autocomplete="${up?'new-password':'current-password'}" style="width:100%"></label></p>`}
  <button class="btn red">${up?'Create account':rs?'Send reset link':'Sign in'}</button> <span id="amsg" class="note">${esc(msg)}</span></form>
  ${rs?'':'<p style="margin-top:18px"><button type="button" class="btn" id="agoogle" style="width:100%">Continue with Google</button></p>'}
  <p class="note">${amode==='in'?'New here? <button type="button" class="linkb" data-amode="up">Create an account</button> · <button type="button" class="linkb" data-amode="reset">Forgot password?</button>':'<button type="button" class="linkb" data-amode="in">Back to sign in</button>'}</p>
  ${up?'<p class="note">After you create your account, the principal gives you access. Teachers then see their own lesson plans, behaviour notes and messages.</p>':''}</section></div>`;
}
document.addEventListener('click',async e=>{
  const am=e.target.closest('[data-amode]');if(am){amode=am.dataset.amode;drawAuth();return}
  if(e.target.id==='agoogle'){try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(err){const m=$('#amsg');if(m)m.textContent=authErr(err)}return}
  if(e.target.id==='signout'){await signOut(auth);return}
  if(e.target.id==='resendv'){try{await sendEmailVerification(auth.currentUser);e.target.textContent='Sent again'}catch(err){e.target.textContent=authErr(err)}return}
  if(e.target.id==='recheck'){location.reload();return}
  if(e.target.id==='backup'){downloadBackup();return}
});
document.addEventListener('submit',async e=>{
  if(e.target.id==='authform'){e.preventDefault();const m=$('#amsg');const email=$('#aemail').value.trim();
    try{
      if(amode==='reset'){await sendPasswordResetEmail(auth,email);m.textContent='Reset link sent. Check your email (and the spam folder).';return}
      m.textContent='Please wait…';
      if(amode==='up'){pendingName=$('#aname').value.trim();const cred=await createUserWithEmailAndPassword(auth,email,$('#apass').value);try{await updateProfile(cred.user,{displayName:pendingName})}catch(_){}try{await sendEmailVerification(cred.user)}catch(_){}}
      else await signInWithEmailAndPassword(auth,email,$('#apass').value);
    }catch(err){m.textContent=authErr(err)}
    return}
  if(e.target.classList.contains('pform')){e.preventDefault();const f=e.target;const uid=f.dataset.uid;const role=f.querySelector('[name=role]').value;const staff=f.querySelector('[name=staff]').value||null;const m=f.querySelector('.pmsg');
    if(role==='teacher'&&!staff){m.textContent='Choose which teacher this account belongs to.';return}
    const clash=Object.entries(S.users).find(([u,x])=>u!==uid&&x.role==='teacher'&&staff&&x.staff===staff);
    if(role==='teacher'&&clash){m.textContent=`${S.staff[staff]?.short||staff} is already linked to ${clash[1].email}. Change that account first.`;return}
    try{await updateDoc(doc(fs,'users',uid),{role,staff:role==='teacher'?staff:null});m.textContent='Saved.'}catch(err){m.textContent='Not saved ('+(err.code||'error')+').'}
    return}
  if(e.target.id==='impform'){e.preventDefault();importData();return}
});

// ---------- people page (principal) ----------
function vPeople(){
  const us=Object.entries(S.users).map(([uid,u])=>({uid,...u})).sort((a,b)=>(a.role==='pending'?0:1)-(b.role==='pending'?0:1)||String(a.name||'').localeCompare(String(b.name||'')));
  const codes=teacherCodes();
  const linked=new Set(us.filter(u=>u.role==='teacher'&&u.staff).map(u=>u.staff));
  const notYet=msgCodes().filter(c=>!linked.has(c)).map(c=>S.staff[c].short);
  const waiting=us.filter(u=>u.role==='pending'&&!ownerEmail(u.email)).length;
  const row=u=>{if(ownerEmail(u.email))return `<tr><td data-l="Person"><b>${esc(u.name||'')}</b><div class="note">${esc(u.email||'')}</div></td><td data-l="Access" colspan="2"><span class="pill ok">Principal</span></td></tr>`;
    return `<tr><td data-l="Person"><b>${esc(u.name||'')}</b><div class="note">${esc(u.email||'')}</div>${u.role==='pending'?'<span class="pill wait">New</span>':''}</td><td data-l="Access" colspan="2"><form class="pform row" data-uid="${esc(u.uid)}" style="margin:0"><label>Access<select name="role">${['pending','teacher','admin','deputy','disabled'].map(r=>`<option value="${r}"${(u.role||'pending')===r?' selected':''}>${ROLE_LABEL[r]}</option>`).join('')}</select></label><label>Teacher name<select name="staff"><option value="">–</option>${codes.map(c=>`<option value="${c}"${u.staff===c?' selected':''}>${esc(S.staff[c].short)}</option>`).join('')}</select></label><button class="btn">Save</button><span class="pmsg note" style="padding-bottom:10px"></span></form></td></tr>`};
  return `<h2 style="margin-top:6px">People${waiting?` · ${waiting} waiting for access`:''}</h2>
  <div class="grid2"><section><div class="scroll"><table class="stack"><thead><tr><th>Person</th><th colspan="2">Access</th></tr></thead><tbody>${us.map(row).join('')||'<tr><td colspan="3" class="muted">Nobody has created an account yet.</td></tr>'}</tbody></table></div>
  <p class="note"><b>Teacher</b>: sends their own lesson plans and behaviour notes and reads your messages. Choose their name so their plans count for them. <b>Arrivals &amp; absence</b>: types staff arrival times and absent students (Ustaad Hassan). <b>Deputy principal</b>: sees and does everything you can, including this page. <b>No access</b>: the account can sign in but sees nothing.</p>
  ${notYet.length?`<p class="note">Teachers without an account yet: ${esc(notYet.join(', '))}. Send them this page's address and ask them to create an account.</p>`:''}</section>
  <aside class="panel"><h2 style="margin-top:0">Data</h2><p class="note">Download a backup of everything (arrivals, absences, lesson plans, approvals, behaviour, messages) as one file. Keep it somewhere safe.</p><p><button class="btn" id="backup">Download backup</button></p>
  <h3>Bring in data</h3><form id="impform"><p class="note">Choose a Midrar data file (from the old Claude apps, or a backup). Records with the same name are replaced; nothing else is deleted.</p><p><input type="file" id="impfile" accept=".json,application/json" required style="width:100%"></p><button class="btn red">Import</button> <span id="impmsg" class="note"></span></form></aside></div>`;
}
function downloadBackup(){
  const C={};[...DATA_COLS,'users'].forEach(k=>C[k]=S[k]||{});
  const blob=new Blob([JSON.stringify({app:'midrar',exported:todayISO(),collections:C},null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='midrar-backup-'+todayISO()+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
async function importData(){
  const m=$('#impmsg');const f=$('#impfile').files[0];if(!f)return;
  let data;try{data=JSON.parse(await f.text())}catch(e){m.textContent='This file is not a Midrar data file.';return}
  if(!data||data.app!=='midrar'||typeof data.collections!=='object'){m.textContent='This file is not a Midrar data file.';return}
  const items=[];Object.entries(data.collections).forEach(([col,docs])=>{if(!DATA_COLS.includes(col)||!docs||typeof docs!=='object')return;Object.entries(docs).forEach(([id,d])=>{if(d&&typeof d==='object'&&/^[A-Za-z0-9_\-.~:@+]{1,200}$/.test(id))items.push([col,id,d])})});
  if(!items.length){m.textContent='Nothing to import in this file.';return}
  const counts={};items.forEach(([c])=>counts[c]=(counts[c]||0)+1);
  if(!confirm(`Import ${items.length} records?\n\n${Object.entries(counts).map(([c,n])=>c+': '+n).join('\n')}\n\nRecords with the same name are replaced.`))return;
  try{for(let i=0;i<items.length;i+=400){const b=writeBatch(fs);items.slice(i,i+400).forEach(([c,id,d])=>b.set(doc(fs,c,id),d));await b.commit();m.textContent=`Imported ${Math.min(i+400,items.length)} of ${items.length}…`}
    m.textContent=`Done: ${items.length} records imported.`}catch(err){m.textContent='Import stopped ('+(err.code||err.message)+'). Records before this point were saved.'}
}

// ---------- homework: record in one go every student who did not do it ----------
function hwAll(){const o=[];Object.entries(S.homework||{}).forEach(([doc,d])=>Object.entries(d.records||{}).forEach(([rid,r])=>o.push({doc,rid,staff:d.staff||doc,...r})));return o.sort((a,b)=>(b.date+(b.at||'')).localeCompare(a.date+(a.at||'')))}
function hwStudentList(cls){const ss=students().filter(s=>s.cls===cls).sort((a,b)=>a.name.localeCompare(b.name));
  if(!ss.length)return '<p class="muted">No students in this class on the student list.</p>';
  return `<div class="hwlist">${ss.map(s=>`<label class="hwrow"><input type="checkbox" name="hws" value="${esc(s.id)}"> ${esc(s.name)}</label>`).join('')}</div>`}
function hwCard(r,canDel){const n=(r.students||[]).length;return `<div class="notecard"><b>${esc(DOW[dObj(r.date).getDay()].slice(0,3))} ${esc(short(r.date))}</b> · ${esc(r.cls)}${r.subject?' · '+esc(r.subject):''} <span class="muted">· ${esc(S.staff[r.staff]?.short||'a teacher')}</span>${r.task?`<div>${esc(r.task)}</div>`:''}<div class="note"><span class="pill late">${n} student${n===1?'':'s'}</span> ${esc((r.students||[]).map(x=>x.name).join(', '))}</div>${canDel?`<button type="button" class="linkb" data-hwdel="${esc(r.doc+'__'+r.rid)}">Delete this record</button>`:''}</div>`}
function vHomework(){
  const ed=S.role.editor;const cls0=S.hwClass&&classes().includes(S.hwClass)?S.hwClass:(classes()[0]||'');
  const form=cantWrite('record homework')||`<section class="panel"><h2 style="margin-top:0">${ed?'Record missing homework for a teacher':'Students who did not do their homework'}</h2><form id="hwform">
  <p>${ed?meSelect('hwme','',true):meSelect('hwme')}</p>
  <p style="display:flex;gap:8px;flex-wrap:wrap"><label>Date<br><input type="date" id="hwd" value="${todayISO()}" required></label><label>Class<br><select id="hwc">${classes().map(k=>`<option${k===cls0?' selected':''}>${esc(k)}</option>`).join('')}</select></label><label>Subject<br><input id="hwsub" maxlength="60" placeholder="e.g. English"></label></p>
  <p><label>Which homework<br><input id="hwtask" maxlength="200" style="width:100%" placeholder="e.g. Exercise 3, page 40"></label></p>
  <p class="note" style="margin-bottom:6px">Tick every student who did not do it. <button type="button" class="linkb" id="hwall">Tick all</button> · <button type="button" class="linkb" id="hwnone">Clear</button></p>
  <div id="hwstu">${hwStudentList(cls0)}</div>
  <p style="margin-top:12px"><button class="btn red">Save</button> <span id="hwcount" class="note">0 ticked</span> <span id="hwmsg" class="note"></span></p></form>${students().length?'':'<p class="note">The student list has not loaded yet.</p>'}</section>`;
  if(!S.role.owner){const mine=hwAll().filter(r=>r.doc===S.me).slice(0,30);
    return `<div class="grid2">${form}<section><h2 style="margin-top:6px">My homework records</h2>${mine.map(r=>hwCard(r,true)).join('')||'<p class="muted">Nothing recorded yet.</p>'}<p class="note">Only the principal sees these records, along with you.</p></section></div>`}
  const [from,to]=periodRange();const recs=hwAll().filter(r=>r.date>=from&&r.date<=to);
  const cnt={};recs.forEach(r=>(r.students||[]).forEach(x=>{const k=x.sid||x.name;cnt[k]=cnt[k]||{n:x.name,c:0,cls:r.cls};cnt[k].c++}));
  const top=Object.values(cnt).sort((a,b)=>b.c-a.c).slice(0,12);const mx=top[0]?.c||1;const total=recs.reduce((s,r)=>s+(r.students||[]).length,0);
  return periodPick()+`<h2 style="margin-top:6px">${total} missed homework${total===1?'':'s'} · ${Object.keys(cnt).length} student${Object.keys(cnt).length===1?'':'s'} · ${recs.length} record${recs.length===1?'':'s'}</h2>
  <div class="grid2"><section>${top.length?`<h2>Missed homework most often</h2>${top.map(x=>`<div class="brow"><span>${esc(x.n)}<div class="note">${esc(x.cls)}</div></span><div class="bar ${x.c>=3?'r':''}" style="width:${x.c/mx*100}%"></div><span class="n" style="text-align:right">${x.c}</span></div>`).join('')}`:''}
  <h2>Latest records</h2>${recs.slice(0,40).map(r=>hwCard(r,true)).join('')||'<p class="muted">No homework records in this period yet.</p>'}</section>${form}</div>`;
}
const hwTick=()=>{const c=$('#hwcount');if(c)c.textContent=document.querySelectorAll('#hwform input[name=hws]:checked').length+' ticked'};
document.addEventListener('change',e=>{if(e.target.id==='hwc'){S.hwClass=e.target.value;const b=$('#hwstu');if(b)b.innerHTML=hwStudentList(e.target.value);hwTick()}if(e.target.name==='hws')hwTick()});
document.addEventListener('click',async e=>{
  if(e.target.id==='hwall'||e.target.id==='hwnone'){document.querySelectorAll('#hwform input[name=hws]').forEach(i=>{i.checked=e.target.id==='hwall'});S.dirty=true;hwTick();return}
  const del=e.target.closest('[data-hwdel]');if(del){const [d,rid]=del.dataset.hwdel.split('__');const r=S.homework[d]?.records?.[rid];if(!r)return;
    if(!confirm(`Delete the homework record for ${r.cls} on ${short(r.date)} (${(r.students||[]).length} students)?`))return;
    const records={...S.homework[d].records};delete records[rid];try{await S.db.collection('homework').doc(d).set({staff:S.homework[d].staff||d,records})}catch(err){alert('Not deleted ('+(err.code||'error')+').')}}
});
document.addEventListener('submit',async e=>{
  if(e.target.id!=='hwform')return;e.preventDefault();const m=$('#hwmsg');const me=S.role.editor?$('#hwme').value:S.me;
  if(!me){m.textContent=S.role.editor?'Choose the teacher first.':'Your account is not linked to a teacher name yet.';return}
  const ids=[...document.querySelectorAll('#hwform input[name=hws]:checked')].map(i=>i.value);if(!ids.length){m.textContent='Tick at least one student.';return}
  const date=$('#hwd').value;if(!date){m.textContent='Choose the date.';return}
  const cls=$('#hwc').value;const st=ids.map(id=>{const s=students().find(x=>x.id===id);return {sid:id,name:s?.name||''}});
  const cur=S.homework[me]||{};const records={...(cur.records||{})};
  records['h'+Date.now().toString(36)]={date,cls,subject:$('#hwsub').value.trim(),task:$('#hwtask').value.trim(),students:st,by:S.uid,at:new Date().toISOString()};
  try{await S.db.collection('homework').doc(me).set({staff:me,records});S.hwClass=cls;done('#hwmsg',`Saved: ${st.length} student${st.length===1?'':'s'} recorded.`)}catch(err){fail('#hwmsg',err)}
});

// ---------- start ----------
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;const b=$('#install');b.hidden=false;b.onclick=async()=>{b.hidden=true;deferredInstall.prompt();deferredInstall=null}});
if(!CONFIGURED){$('#view').innerHTML=empty('This app is not connected to Firebase yet. Paste your Firebase settings into config.js (see README.md).');$('#tabs').hidden=true;$('#dayswitch').hidden=true}
else onAuthStateChanged(auth,async user=>{
  if(userUnsub){userUnsub();userUnsub=null}
  stopAll();curRole='';S.gate=null;
  if(!user){S.uid=null;S.rname=null;S.me=null;S.myName=null;ALLOWED=[];resetData();amode='in';$('#subline').textContent='Staff arrivals, lesson plans and behaviour';showAuth(true);drawAuth();return}
  showAuth(false);S.uid=user.uid;$('#uname').textContent=user.displayName||user.email||'';
  let owner=false;
  if(ownerEmail(user.email)){try{await user.reload();await user.getIdToken(true)}catch(_){}owner=!!auth.currentUser?.emailVerified;
    if(!owner){gate(`<div class="msg"><b>Check your email.</b> We sent a link to ${esc(user.email)}. Click it to confirm this is your address, then come back here.</div><p><button class="btn red" id="recheck">I have clicked the link</button> <button class="btn" id="resendv">Send the link again</button></p>`);return}}
  const ref=doc(fs,'users',user.uid);
  userUnsub=onSnapshot(ref,async snap=>{
    if(!snap.exists()){try{await setDoc(ref,{name:pendingName||user.displayName||String(user.email||'').split('@')[0],email:String(user.email||'').toLowerCase(),role:owner?'owner':'pending',staff:null,at:new Date().toISOString()})}catch(err){gate(empty('Could not create your account record ('+(err.code||'error')+'). Check that the database rules are published (README step 4).'))}return}
    const u=snap.data();S.myName=u.name||user.email;$('#uname').textContent=S.myName;
    const role=(owner||u.role==='deputy')?'owner':u.role;
    if(['owner','admin','teacher'].includes(role))startRole(role,u.staff);
    else gate(role==='disabled'?empty('This account has no access. Ask the principal if you think this is a mistake.'):`<h2 style="margin-top:6px">Welcome, ${esc(u.name||'')}</h2><div class="msg">Your account is waiting for the principal to give you access. This page updates by itself as soon as that happens.</div>`);
  },err=>gate(empty('Could not read your account ('+(err.code||'error')+').')));
});

}
