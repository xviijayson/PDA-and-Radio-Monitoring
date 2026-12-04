const KEY='jt_dc_log_v2';let cfg={hub:'J&T Cargo Distribution Center',leaders:[],staff:[]},db=[];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const today=()=>iso(new Date()),tm=()=>new Date().toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'});
const fd=d=>new Date(d+'T00:00:00').toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'});
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0),lines=v=>$(v).value.split('\n').map(s=>s.trim()).filter(Boolean);
const num=id=>Math.max(0,parseInt($(id).value)||0);
const STOCK={pda:39,radio:11};
function returnedCount(x,k){
 const field=k==='pda'?'returnedPda':'returnedRadio',total=Math.max(0,Number(x[k])||0);
 if(x[field]!==undefined&&Number.isFinite(Number(x[field])))return Math.min(total,Math.max(0,Number(x[field])));
 return x.ret?total:0;
}
const remainingCount=(x,k)=>Math.max(0,(Number(x[k])||0)-returnedCount(x,k));
const fullyReturned=x=>remainingCount(x,'pda')===0&&remainingCount(x,'radio')===0;
const available=k=>Math.max(0,STOCK[k]-db.reduce((s,x)=>s+remainingCount(x,k),0));
let returnId=null;
function load(){try{db=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){db=[]}}
function store(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Could not save. Export a backup.')}}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function tab(n){$$('.tab').forEach(s=>s.classList.toggle('on',s.id===n));$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===n));render()}
function clock(){const d=new Date();$('#clk').textContent=d.toLocaleTimeString('en-PH');$('#dt').textContent=d.toLocaleDateString('en-PH',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}
function retBtn(x){
 if(!(x.pda||x.radio))return '-';
 return fullyReturned(x)?`<span class="ok">Fully returned${x.ret?' at '+esc(x.ret):''}</span>`:`<button class="s" data-a="ret" data-id="${x.id}">Record Return</button>`;
}
function openReturn(x){
 returnId=x.id;
 const pda=remainingCount(x,'pda'),radio=remainingCount(x,'radio');
 $('#returnPda').max=pda;$('#returnPda').value=pda;
 $('#returnRadio').max=radio;$('#returnRadio').value=radio;
 $('#returnSummary').textContent=`${x.leader}: ${pda} PDA(s) and ${radio} radio(s) still out.`;
 $('#returnDialog').showModal();
}
$('#returnForm').addEventListener('submit',ev=>{
 ev.preventDefault();
 const x=db.find(r=>r.id===returnId);
 if(!x){$('#returnDialog').close();return toast('Record not found.')}
 const pda=num('#returnPda'),radio=num('#returnRadio');
 if(pda>remainingCount(x,'pda'))return toast('The PDA return exceeds the outstanding quantity.');
 if(radio>remainingCount(x,'radio'))return toast('The radio return exceeds the outstanding quantity.');
 if(!pda&&!radio)return toast('Enter at least one returned item.');
 x.returnedPda=returnedCount(x,'pda')+pda;
 x.returnedRadio=returnedCount(x,'radio')+radio;
 x.ret=tm();store();$('#returnDialog').close();render();toast('Return recorded.');
});
$('#cancelReturn').onclick=()=>$('#returnDialog').close();
function add(print){
 const e={id:Date.now(),date:$('#fd').value||today(),time:tm(),leader:$('#fl').value.trim(),by:$('#fb').value.trim(),pda:num('#fp'),radio:num('#fr'),hv:num('#fh'),dev:lines('#fv'),wb:lines('#fw'),returnedPda:0,returnedRadio:0,ret:null};
 if(!e.leader)return toast('Enter the Team Leader name.');
 if(!e.pda&&!e.radio&&!e.hv)return toast('Enter at least one quantity.');
 const pdaAvailable=available('pda'),radioAvailable=available('radio');
 if(e.pda>pdaAvailable)return toast('Only '+pdaAvailable+' of 39 PDAs are currently available.');
 if(e.radio>radioAvailable)return toast('Only '+radioAvailable+' of 11 radios are currently available.');
 db.push(e);store();['#fp','#fr','#fh'].forEach(i=>$(i).value=0);['#fl','#fv','#fw'].forEach(i=>$(i).value='');
 toast('Saved.');if(print)receipt(e);tab('dash');
}
function receipt(e){
 const wb=e.wb.length?`<hr><div>Waybills (high-value):</div><div>${e.wb.slice(0,5).map(esc).join('<br>')}${e.wb.length>5?'<br>+'+(e.wb.length-5)+' more':''}</div>`:'';
 const dv=e.dev.length?`<div>Device: ${esc(e.dev.slice(0,6).join(', '))}</div>`:'';
 $('#rc').innerHTML=`<img src="assets/logo.png" alt=""><div class="c">${esc(cfg.hub)}<br>PDA / RADIO / HIGH-VALUE RECEIPT</div><hr>
 <div class="l"><span>Date:</span><span>${fd(e.date)}</span></div><div class="l"><span>Time:</span><span>${esc(e.time)}</span></div>
 <div class="l"><span>Team Leader:</span><span>${esc(e.leader)}</span></div><hr>
 <div class="l b"><span>PDA</span><span>${e.pda}</span></div><div class="l b"><span>RADIO</span><span>${e.radio}</span></div><div class="l b"><span>HIGH-VALUE</span><span>${e.hv}</span></div>${dv}${wb}
 <div class="sg"><div>${esc(e.by||'')}<br>Issued By</div><div>${esc(e.leader)}<br>Team Leader Signature</div></div>`;
 setTimeout(()=>window.print(),150);
}
function dash(){
 const t=db.filter(x=>x.date===today());
 $('#kp').textContent=sum(t,'pda');$('#kr').textContent=sum(t,'radio');$('#kh').textContent=sum(t,'hv');
 $('#ko').textContent=t.reduce((s,x)=>s+remainingCount(x,'pda'),0)+' / '+t.reduce((s,x)=>s+remainingCount(x,'radio'),0);$('#ka').textContent=available('pda')+' / '+available('radio');
 $('#today').innerHTML=t.slice().reverse().map(x=>`<tr><td>${esc(x.time)}</td><td>${esc(x.leader)}</td><td class="n">${x.pda}</td><td class="n">${x.radio}</td><td class="n">${x.hv?`<span class="tag">${x.hv}</span>`:0}</td><td class="n">${returnedCount(x,'pda')}</td><td class="n">${returnedCount(x,'radio')}</td><td>${retBtn(x)}</td></tr>`).join('');
 $('#te').hidden=t.length>0;
 const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return iso(d)});
 const v=days.map(d=>{const a=db.filter(x=>x.date===d);return sum(a,'pda')+sum(a,'radio')}),mx=Math.max(1,...v);
 $('#bars').innerHTML=days.map((d,i)=>`<div class="bar"><span>${v[i]}</span><i style="height:${v[i]/mx*100}%"></i><span>${d.slice(5)}</span></div>`).join('');
 const m=today().slice(0,7),by={};db.filter(x=>x.date.startsWith(m)).forEach(x=>{(by[x.leader]=by[x.leader]||new Set()).add(x.date)});
 $('#top').innerHTML=Object.entries(by).sort((a,b)=>b[1].size-a[1].size).slice(0,5).map(([k,s])=>`<tr><td>${esc(k)}</td><td class="n">${s.size} days</td></tr>`).join('')||'<tr><td class="empty">No data yet.</td></tr>';
}
function hist(){
 const f=$('#hf').value,t=$('#ht').value,p=$('#hp').value.trim().toLowerCase();
 const l=db.filter(x=>(!f||x.date>=f)&&(!t||x.date<=t)&&(!p||x.leader.toLowerCase().includes(p))).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 $('#hr').innerHTML=l.map(x=>`<tr><td>${fd(x.date)}</td><td>${esc(x.time)}</td><td>${esc(x.leader)}</td><td class="n">${x.pda}</td><td class="n">${x.radio}</td><td class="n">${x.hv?`<span class="tag">${x.hv}</span>`:0}</td><td class="n">${returnedCount(x,'pda')}</td><td class="n">${returnedCount(x,'radio')}</td><td>${esc(x.dev.join(', '))}</td><td>${esc(x.by)}</td><td>${retBtn(x)}</td><td><button class="s" data-a="pr" data-id="${x.id}">Print</button> <button class="s d" data-a="del" data-id="${x.id}">Delete</button></td></tr>`).join('');
 $('#hft').innerHTML=l.length?`<tr><td colspan="3">Total (${l.length} records)</td><td class="n">${sum(l,'pda')}</td><td class="n">${sum(l,'radio')}</td><td class="n">${sum(l,'hv')}</td><td class="n">${l.reduce((s,x)=>s+returnedCount(x,'pda'),0)}</td><td class="n">${l.reduce((s,x)=>s+returnedCount(x,'radio'),0)}</td><td colspan="4"></td></tr>`:'';
 $('#he').hidden=l.length>0;
 const g={};l.forEach(x=>{const s=g[x.leader]=g[x.leader]||{d:new Set(),p:0,r:0,h:0,last:''};s.d.add(x.date);s.p+=x.pda;s.r+=x.radio;s.h+=x.hv;if(x.date>s.last)s.last=x.date});
 $('#ps').innerHTML=Object.entries(g).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,s])=>`<tr><td><span class="link" data-a="who" data-n="${esc(k)}">${esc(k)}</span></td><td class="n">${s.d.size}</td><td class="n">${s.p}</td><td class="n">${s.r}</td><td class="n">${s.h}</td><td>${fd(s.last)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">No data yet.</td></tr>';
}
function render(){
 const names=[...new Set([...cfg.leaders,...db.map(x=>x.leader)])];
 $('#pl').innerHTML=names.map(n=>`<option value="${esc(n)}">`).join('');$('#sl').innerHTML=cfg.staff.map(n=>`<option value="${esc(n)}">`).join('');
 const pdaAvailable=available('pda'),radioAvailable=available('radio');
 $('#fp').max=pdaAvailable;$('#fr').max=radioAvailable;
 $('#stockInfo').textContent='Available now: '+pdaAvailable+' of 39 PDAs and '+radioAvailable+' of 11 radios.';
 $('#hub').textContent=cfg.hub;dash();hist();
}
document.addEventListener('click',ev=>{
 const t=ev.target,id=t.dataset.id,x=db.find(r=>r.id==id);
 if(t.closest('.tabs')&&t.dataset.t)tab(t.dataset.t);
 if(t.dataset.a==='ret')openReturn(x);
 if(t.dataset.a==='pr')receipt(x);
 if(t.dataset.a==='del'&&confirm('Delete this record?')){db=db.filter(r=>r.id!=id);store();render()}
 if(t.dataset.a==='who'){$('#hp').value=t.dataset.n;hist()}
});
$('#sp').onclick=()=>add(true);$('#so').onclick=()=>add(false);
['#hf','#ht','#hp'].forEach(i=>$(i).addEventListener('input',hist));
$('#hc').onclick=()=>{['#hf','#ht','#hp'].forEach(i=>$(i).value='');hist()};
$('#csv').onclick=()=>{const q=s=>'"'+String(s).replace(/"/g,'""')+'"';
 const r=[['Date','Time','Name','PDA','Radio','High-Value','PDA Returned','Radio Returned','Device Numbers','Waybills','Issued By','Return Time']].concat(db.map(x=>[x.date,x.time,x.leader,x.pda,x.radio,x.hv,returnedCount(x,'pda'),returnedCount(x,'radio'),x.dev.join(' | '),x.wb.join(' | '),x.by,x.ret||'']));
 dl('jt-dc-log.csv','\ufeff'+r.map(a=>a.map(q).join(',')).join('\n'),'text/csv')};
function dl(n,c,t){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:t}));a.download=n;a.click()}
$('#ex').onclick=()=>dl('jt-dc-backup-'+today()+'.json',JSON.stringify({app:'jt-dc-log',exported:new Date().toISOString(),records:db},null,2),'application/json');
$('#im').onclick=()=>$('#imf').click();
$('#imf').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result),ids=new Set(db.map(x=>x.id));
 const n=(j.records||[]).filter(x=>x&&x.id&&!ids.has(x.id));db=db.concat(n);store();render();toast(n.length+' records imported.')}catch(err){toast('Could not read the file.')}};r.readAsText(f)};
$('#clr').onclick=()=>{if(confirm('Delete ALL records? This cannot be undone.')){db=[];store();render()}};
load();$('#fd').value=today();clock();setInterval(clock,1000);
fetch('config.json').then(r=>r.json()).then(c=>{cfg={...cfg,...c}}).catch(()=>{}).finally(render);
