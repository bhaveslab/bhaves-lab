const el = id => document.getElementById(id);
const api = (action='',method='GET',data) => fetch('/api/academy-access'+(action?'?action='+action:''),{
  method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined,cache:'no-store'
});
let step;
async function refresh() {
  for (const id of ['student','report','media','buy','next','logout','login']) el(id).hidden=true;
  const response=await api();
  if(response.status===401){el('login').hidden=false;el('status').textContent='Use your invitation to enter.';return;}
  if(!response.ok) throw Error('Private Academy access is unavailable.');
  const {role}=await response.json();
  el('logout').hidden=false;
  if(role==='operator'){
    const report=await api('report');
    if(!report.ok) throw Error('Reporting is unavailable.');
    const data=await report.json();
    const list=el('report').querySelector('dl');
    list.replaceChildren();
    for(const [key,label] of Object.entries({students:'Active students',last_verified_enrollments:'Last verified enrollments',completed:'Completed practices',last_payment_check:'Latest payment check',last_progress:'Latest progress update'})){
      const term=document.createElement('dt'), value=document.createElement('dd');
      term.textContent=label;value.textContent=data[key]??'None yet';list.append(term,value);
    }
    el('report').hidden=false;el('status').textContent='Operator access';return;
  }
  el('student').hidden=false;
  const section=await api('lesson');
  if(section.status===403){el('buy').hidden=false;el('instruction').textContent='Enroll to open the classroom.';el('status').textContent='Private test enrollment';return;}
  if(!section.ok)throw Error('The classroom is unavailable. Your progress is saved.');
  const data=await section.json();step=data.step;
  el('status').textContent=data.completed?'Practice completed':data.title;
  el('instruction').textContent=data.instruction;el('next').hidden=data.completed;
  if(data.hasVideo){el('media').src='/api/academy-access?action=media';el('media').hidden=false;}
}
function run(fn){return async e=>{e?.preventDefault();const button=e?.submitter??e?.currentTarget;if(button)button.disabled=true;
  try{await fn();}catch(error){el('status').textContent=error.message;}finally{if(button)button.disabled=false;}};}
el('login').onsubmit=run(async()=>{const field=el('login').querySelector('input');const r=await api('','POST',{invitation:field.value});field.value='';if(!r.ok)throw Error('Sign-in could not be completed.');await refresh();});
el('logout').onclick=run(async()=>{if(!(await api('','DELETE')).ok)throw Error('Sign-out could not be completed.');location.reload();});
el('next').onclick=run(async()=>{if(!(await api('progress','POST',{step})).ok)throw Error('Progress could not be saved.');await refresh();});
el('buy').onclick=run(async()=>{const r=await api('checkout','POST');if(r.status===409)return refresh();if(!r.ok)throw Error('Test checkout is unavailable.');location.assign((await r.json()).url);});
run(refresh)();
