import { readQuestionnaires } from '../api/_lib/discovery/questionnaires.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const {JSDOM}=await import(process.env.JSDOM_TEST_MODULE);
const read=name=>readFile(new URL('../public/'+name,import.meta.url),'utf8');
const html=await read('discovery.html'),locales=await read('discovery-assets/locales.js'),script=await read('discovery-assets/portal.js');
const qrScript=await read('discovery-assets/qr.js');
const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
function mount(path,fetch){const d=new JSDOM(html,{url:'https://discovery.example.test'+path,runScripts:'outside-only'});const w=d.window;w.scrollTo=()=>{};w.fetch=fetch;w.eval(qrScript);w.eval(locales);w.eval(script);return d;}
const response=(value,status=200)=>({ok:status===200,status,json:async()=>value});
test('locked visitors never see the questionnaire or reviewer records',async()=>{
  const d=mount('/discovery',async()=>response({},401));await tick();assert.match(d.window.document.querySelector('h1').textContent,/Private invitation required/);assert.equal(d.window.document.querySelectorAll('textarea,input').length,0);d.window.close();
  const admin=mount('/admin/discovery',async()=>response({},401));await tick();assert.ok(admin.window.document.querySelector('#admin-token'));assert.equal(admin.window.document.querySelectorAll('[data-record]').length,0);admin.window.close();
});
for(const isV2 of [false,true]) test((isV2?'V2 ':'V1 ' )+'five languages, right-to-left Arabic, Unicode draft and explicit submit',async()=>{
  let draft={name:'Fictional',answer_language:'',locale:'en',answers:{},step:-1,version:0,receipt:null};Object.assign(draft,{questionnaire_version:isV2?'discovery-v2':'discovery-v1',questionnaire:isV2?readQuestionnaires().v2:readQuestionnaires().v1});
  const key=isV2?'v2_s1q1':'s1q1';let submitted=false;let tokenSeen=false;
  const d=mount((isV2?'/i':'/discovery/invite')+'#token='+'a'.repeat(22),async(url,options)=>{
    const action=url.split('/').pop();const data=options.body?JSON.parse(options.body):null;
    if(action==='redeem'){tokenSeen=data.token==='a'.repeat(22);return response({ok:true});}
    if(action==='session')return response(structuredClone(draft));
    if(action==='draft'){draft={...draft,...data,version:draft.version+1};return response({version:draft.version});}
    if(action==='submit'){assert.equal(data.consent,true);submitted=true;draft.receipt='fictional-receipt';return response({receipt:draft.receipt});}
    return response({},400);
  });
  await tick();const w=d.window,doc=w.document;assert.equal(tokenSeen,false);const pre=doc.querySelector('#display-language');pre.value='ar';pre.dispatchEvent(new w.Event('change'));assert.equal(tokenSeen,false);doc.querySelector('#open-invitation button').click();await tick();assert.ok(tokenSeen);assert.equal(doc.documentElement.lang,'ar');assert.equal(w.location.hash,'');assert.equal(doc.querySelectorAll('#rail-steps button').length,5);
  doc.querySelector('#next').click();await tick();assert.equal(doc.querySelectorAll('textarea').length,isV2?5:4);
  const sample='مرحبا — 你好 — français — español';doc.getElementById(key).value=sample;doc.getElementById(key).dispatchEvent(new w.Event('input'));
  for(const locale of ['es','fr','ar','zh','en']){const picker=doc.querySelector('#display-language');picker.value=locale;picker.dispatchEvent(new w.Event('change'));assert.equal(doc.documentElement.lang,locale);assert.equal(doc.documentElement.dir,locale==='ar'?'rtl':'ltr');assert.equal(doc.getElementById(key).value,sample);assert.equal(doc.getElementById(key).dir,'auto');}
  doc.querySelector('#save').click();await tick();assert.equal(draft.answers[key],sample);assert.match(doc.querySelector('#status').textContent,/Saved on server/);assert.equal(w.sessionStorage.length,0);assert.equal(w.localStorage.length,0);
  doc.querySelector('[data-step="4"]').click();await tick();doc.querySelector('#next').click();await tick();assert.equal(doc.querySelectorAll('.review-answer').length,isV2?25:20);assert.ok(doc.querySelector('#submit').disabled);doc.querySelector('#consent').checked=true;doc.querySelector('#consent').dispatchEvent(new w.Event('change'));doc.querySelector('#submit').click();await tick();assert.ok(submitted);assert.match(doc.querySelector('#portal').textContent,/fictional-receipt/);d.window.close();
});

test('reviewer opens the exact issued participant link without copying it', async () => {
  const invite = 'https://discovery.example.test/discovery/invite#token=fictional-example';
  const dom = mount('/admin/discovery', async url =>
    response(url.endsWith('/admin-invite') ? {link:invite} : {records:[]}));
  await tick();
  const doc = dom.window.document;
  doc.getElementById('invite').click();
  await tick();
  const open = doc.querySelector('#invitation a');
  assert.equal(open.href, invite);
  assert.equal(open.target, '_blank');
  assert.equal(open.rel, 'noopener noreferrer');
  assert.equal(doc.getElementById('invite-link').value, invite);
  dom.window.close();
});

for (const mobile of [false,true]) test('invitation sharing with '+(mobile?'phone':'desktop')+' capabilities', async()=>{
  const link='https://discovery.example.test/i#token='+'a'.repeat(22);
  const dom=mount('/admin/discovery',async url=>response(url.endsWith('/admin-invite')?{link}:{records:[]}));
  const w=dom.window,doc=w.document;let copied,shared,download;
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async value=>{copied=value;}}});
  if(mobile) w.navigator.share=async data=>{shared=data.url;};
  w.URL.createObjectURL=()=> 'blob:local-test';
  w.HTMLAnchorElement.prototype.click=function(){download=this.download;};
  await tick();doc.getElementById('invite').click();await tick();
  doc.getElementById('copy-invitation').click();await tick();assert.equal(copied,link);
  const share=doc.getElementById('share-invitation');assert.equal(share.hidden,!mobile);
  if(mobile){share.click();await tick();assert.equal(shared,link);}
  assert.ok(doc.querySelector('#invitation svg path').getAttribute('d').length>1000);
  doc.getElementById('download-invitation').click();assert.equal(download,'discovery-invitation.svg');
  dom.window.close();
});

test('Control Center shortcut requires reviewer access and displays the private overview', async () => {
  const locked = mount('/console', async () => response({}, 401));
  await tick();
  assert.ok(locked.window.document.querySelector('#admin-token'));
  assert.equal(locked.window.document.querySelector('.console-summary'), null);
  locked.window.close();
  const owner = mount('/console', async () => response({ records: [] }));
  await tick();
  assert.ok(owner.window.document.querySelector('.console-summary'));
  assert.ok(owner.window.document.querySelector('#invite'));
  owner.window.close();
});

test('fragment-free invitation route accepts an explicit code without automatic redemption',async()=>{
  let requests=0;
  const dom=mount('/i',async(url,options)=>{
    if(url.endsWith('/session'))return response({},401);
    requests++; assert.equal(JSON.parse(options.body).token,'b'.repeat(22));return response({},403);
  });
  await tick();
  const w=dom.window,doc=w.document;
  assert.equal(requests,0);
  const field=doc.querySelector('#invitation-code');
  field.value='b'.repeat(22);field.dispatchEvent(new w.Event('input'));
  doc.querySelector('#open-invitation button').click();
  await tick();assert.equal(requests,1);assert.equal(doc.querySelector('#invitation-code').value,field.value);
  dom.window.close();
});
