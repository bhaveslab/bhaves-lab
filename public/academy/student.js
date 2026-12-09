const el = id => document.getElementById(id);
const api = (action='',method='GET',data) => fetch('/api/academy-access'+(action?'?action='+action:''),{
  method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined,cache:'no-store'
});
let step;
let notes = {};
const phases = [
{title:'Orientation and instruction',sections:[['Orientation','This is a temporary learning journey. Take your time and notice what is available before naming it.'],['Instruction','Trace state, perception, formation, decision, experience and reality as lenses on ordinary motion.'],['Demonstration','Example: you reach for a phone before deciding why. Observe what your body feels and what stands out.'],['Recognition checkpoint','Can you distinguish what was observed from an interpretation?']]},
{title:'Experiment and documentation',sections:[['Experimentation','Try a small change in a familiar situation. Record what happened before and after.'],['Private documentation','Document the situation, state, observations, interpretation, choice and outcome. “I don’t know yet” is valid.'],['Laboratory review','Compare entries for repeated patterns without forcing a conclusion.'],['Recognition checkpoint','What has actually repeated, and what is still uncertain?']]},
{title:'Integration and completion',sections:[['Integration','Trace one situation forward and backward through the six lenses. Identify one available choice.'],['Laboratory review','Compare the new observation with the first. Separate fact, interpretation and open questions.'],['Recognition checkpoint','Explain the framework using your own example.'],['Completion','Export your personal record and return to the experiment whenever useful.']]}
];
function renderClassroom(data){const phase=phases[data.step];el('classroom').hidden=false;el('checkpoint').textContent=data.completed?'Course practice completed':`Checkpoint ${data.step+1} of ${phases.length}`;el('classroom-title').textContent=phase.title;el('classroom-content').replaceChildren();for(const [heading,copy] of phase.sections){const h=document.createElement('h4');h.textContent=heading;const p=document.createElement('p');p.textContent=copy;el('classroom-content').append(h,p);}el('journal').value=notes[data.step]??'';}

async function refresh() {
  for (const id of ['student','report','media','buy','next','logout','login','classroom']) el(id).hidden=true;
  const response=await api();
  if(response.status===401){notes={};el('journal').value='';el('login').hidden=false;el('status').textContent='Use your invitation to enter.';return;}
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
  const data=await section.json();step=data.step;renderClassroom(data);
  const outline = el('classroom-outline');
  outline.replaceChildren(...phases.map(({title}, index) => {
    const item = document.createElement('li');
    item.textContent = title;
    if (index === data.step) item.setAttribute('aria-current', 'step');
    return item;
  }));
  el('media-pending').hidden = data.hasVideo;
  el('status').textContent=data.completed?'Practice completed':data.title;
  el('instruction').textContent=data.instruction;el('next').hidden=data.completed;
  if(data.hasVideo){el('media').src='/api/academy-access?action=media';el('media').hidden=false;}
}
el('media').addEventListener('error', () => {
  el('media').hidden = true;
  el('media-pending').textContent = 'Lesson media is temporarily unavailable.';
  el('media-pending').hidden = false;
});
function run(fn){return async e=>{e?.preventDefault();const button=e?.submitter??e?.currentTarget;if(button)button.disabled=true;
  try{await fn();}catch(error){el('status').textContent=error.message;}finally{if(button)button.disabled=false;}};}
el('login').onsubmit=run(async()=>{const field=el('login').querySelector('input');const r=await api('','POST',{invitation:field.value});field.value='';if(!r.ok)throw Error('Sign-in could not be completed.');await refresh();});
el('logout').onclick=run(async()=>{if(!(await api('','DELETE')).ok)throw Error('Sign-out could not be completed.');notes={};el('journal').value='';location.reload();});
el('next').onclick=run(async()=>{if(!(await api('progress','POST',{step})).ok)throw Error('Progress could not be saved.');await refresh();});
el('buy').onclick=run(async()=>{const r=await api('checkout','POST');if(r.status===409)return refresh();if(!r.ok)throw Error('Test checkout is unavailable.');location.assign((await r.json()).url);});
el('journal').addEventListener('input',()=>{if(Number.isInteger(step))notes[step]=el('journal').value;});
el('export').onclick=()=>{const file=new Blob([JSON.stringify({course:'unlimited-possibilities',checkpoint:step,notes},null,2)],{type:'application/json'});const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download='academy-personal-record.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
run(refresh)();
