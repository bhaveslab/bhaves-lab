const el = id => document.getElementById(id);
const api = (action='',method='GET',data) => fetch('/api/academy-access'+(action?'?action='+action:''),{
  method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined,cache:'no-store'
});
const fields=[['when','Date and time'],['state','How are you operating?'],['other','Other states present, if any'],['dominant','Dominant state, if identifiable'],['unclear','What remains unclear?']];
let step, completed=false, revision=0, dirty=false, saving=null, timer, conflict=false, journalReady=false;
function renderEntries(entries){
  const root=el('entries');root.replaceChildren();
  entries.forEach((entry,i)=>{
    const group=document.createElement('fieldset'),legend=document.createElement('legend');
    legend.textContent='Observation '+(i+1);group.append(legend);
    fields.forEach(([key,label])=>{
      const title=document.createElement('label'),input=document.createElement(key==='when'?'input':'textarea');
      input.id='entry-'+i+'-'+key;title.htmlFor=input.id;title.textContent=label;
      input.maxLength=key==='when'?40:2000;input.value=entry[key]??'';
      if(key==='when'){input.type='text';input.placeholder='e.g. Jan 18, 9:00 AM';}
      group.append(title,input);
    });root.append(group);
  });
}
const entries=()=>Array.from({length:3},(_,i)=>Object.fromEntries(fields.map(([key])=>[key,el('entry-'+i+'-'+key).value])));
const complete=()=>journalReady&&entries().every(e=>e.when.trim()&&e.state.trim());
function updateNext(){
  el('next').textContent=step===2?'Complete lesson':'Continue';
  el('next').hidden=!journalReady||completed;
  el('next').disabled=step===2&&(!complete()||dirty||saving||conflict);
}
function status(message){el('saveStatus').textContent=message;}
async function loadJournal(){
  const r=await api('assignment');
  if(!r.ok)throw Error('Your observation record is unavailable. Please try again.');
  const data=await r.json();revision=data.revision;renderEntries(data.entries);journalReady=true;dirty=false;conflict=false;
  el('reloadJournal').hidden=true;el('assignment').hidden=false;status('Ready. Changes are saved automatically.');updateNext();
}
async function save(){
  clearTimeout(timer);
  if(conflict||!journalReady)return false;
  if(saving){await saving;return dirty&&!conflict?save():!conflict;}
  if(!dirty)return true;
  const draft=entries();dirty=false;status('Saving…');updateNext();
  saving=(async()=>{
    try{
      const r=await api('assignment','POST',{revision,entries:draft});
      if(r.status===409){conflict=true;dirty=true;el('reloadJournal').hidden=false;status('A newer record exists. Download your current draft before reloading.');return false;}
      if(!r.ok)throw Error('Could not save. Your text is still here; retry Save observations.');
      revision=(await r.json()).revision;
      status(dirty?'Changes pending…':'Saved.');return true;
    }catch(e){dirty=true;status(e.message||'Could not save. Retry Save observations.');return false;}
  })();
  const ok=await saving;saving=null;updateNext();
  if(ok&&dirty&&!conflict){clearTimeout(timer);timer=setTimeout(()=>void save(),800);}
  return ok&&!dirty;
}
el('journal').addEventListener('input',()=>{dirty=true;status(conflict?'Newer saved record exists. Download this draft before reloading.':'Changes pending…');updateNext();clearTimeout(timer);if(!conflict)timer=setTimeout(()=>void save(),1000);});
el('journal').addEventListener('submit',e=>{e.preventDefault();void save();});
el('exportJournal').onclick=()=>{
  const record=entries().map((entry,i)=>['Observation '+(i+1),...fields.map(([key,label])=>label+': '+entry[key])].join('\n')).join('\n\n');
  const url=URL.createObjectURL(new Blob(['Unlimited Possibilities — Lesson 1: State\n\n'+record],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='State_Observation_Record.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function preparePrint(){
  if(!journalReady)return;
  const root=el('printRecord');root.replaceChildren();
  entries().forEach((entry,i)=>{
    const article=document.createElement('article'),heading=document.createElement('h4');heading.textContent='Observation '+(i+1);article.append(heading);
    for(const [key,label] of fields){const p=document.createElement('p');p.textContent=label+': '+(entry[key]||'________________________');article.append(p);}
    root.append(article);
  });
}
window.addEventListener('beforeprint',preparePrint);
el('printJournal').onclick=()=>{preparePrint();window.print();};
el('reloadJournal').onclick=async()=>{if(!confirm('Reload the saved version? Your unsaved changes will be replaced. Download a copy first if needed.'))return;try{await loadJournal();}catch(e){status(e.message);}};
window.addEventListener('beforeunload',e=>{if(dirty||saving){e.preventDefault();e.returnValue='';}});
async function refresh() {
  for (const id of ['student','report','media','mediaPending','buy','next','logout','login','assignment']) el(id).hidden=true;
  const response=await api();
  if(response.status===401){journalReady=false;el('entries').replaceChildren();el('media').removeAttribute('src');el('media').load();el('login').hidden=false;el('status').textContent='Use your invitation to enter.';return;}
  if(!response.ok) throw Error('Private Academy access is unavailable.');
  const {role}=await response.json();
  el('logout').hidden=false;
  if(role==='operator'){
    const report=await api('report');
    if(!report.ok) throw Error('Reporting is unavailable.');
    const data=await report.json();
    const list=el('report').querySelector('dl');list.replaceChildren();
    for(const [key,label] of Object.entries({students:'Active students',last_verified_enrollments:'Last verified enrollments',completed:'Completed practices',last_payment_check:'Latest payment check',last_progress:'Latest progress update'})){
      const term=document.createElement('dt'), value=document.createElement('dd');
      term.textContent=label;value.textContent=data[key]??'None yet';list.append(term,value);
    }
    el('report').hidden=false;el('status').textContent='Operator access';return;
  }
  el('student').hidden=false;
  const section=await api('lesson');
  if(section.status===403){journalReady=false;el('entries').replaceChildren();el('media').removeAttribute('src');el('media').load();el('buy').hidden=false;el('instruction').textContent='Enroll to open the classroom.';el('status').textContent='Private test enrollment';return;}
  if(!section.ok)throw Error('The classroom is unavailable. Please try again.');
  const data=await section.json();step=data.step;completed=data.completed;
  el('status').textContent=completed?'Lesson completed':data.title;
  el('instruction').textContent=data.instruction;
  if(data.hasVideo){if(!el('media').getAttribute('src'))el('media').src='/api/academy-access?action=media';el('media').hidden=false;}
  else el('mediaPending').hidden=false;
  if(!journalReady)await loadJournal();else{el('assignment').hidden=false;updateNext();}
}
function run(fn){return async e=>{e?.preventDefault();const button=e?.submitter??e?.currentTarget;if(button)button.disabled=true;
  try{await fn();}catch(error){el('status').textContent=error.message;}finally{if(button)button.disabled=false;updateNext();}};}
el('login').onsubmit=run(async()=>{const field=el('login').querySelector('input');const r=await api('','POST',{invitation:field.value});field.value='';if(!r.ok)throw Error('Sign-in could not be completed.');await refresh();});
el('logout').onclick=run(async()=>{if((dirty||saving)&&!(await save())&&!confirm('Your latest changes are not saved. Sign out anyway?'))return;if(!(await api('','DELETE')).ok)throw Error('Sign-out could not be completed.');dirty=false;location.reload();});
el('next').onclick=run(async()=>{if(!(await save()))throw Error('Save your observations before continuing.');const r=await api('progress','POST',{step});if(r.status===409)throw Error('Complete and save all three observations before finishing the lesson.');if(!r.ok)throw Error('Progress could not be saved.');await refresh();});
el('buy').onclick=run(async()=>{const r=await api('checkout','POST');if(r.status===409)return refresh();if(!r.ok)throw Error('Test checkout is unavailable.');location.assign((await r.json()).url);});
run(refresh)();
