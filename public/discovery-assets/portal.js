(() => {
  'use strict';
  const catalog = window.DISCOVERY_I18N;
  const copy = {
    en: ['Private invitation required','Use your individual invitation to enter The Discovery.','This protected preview accepts fictional test data only. Every question is optional. Your answers are stored for authorized review; do not share sensitive information.','Save draft','Saving…','Saved on server','Not saved. Please retry.','Submit answers','I acknowledge the preview privacy notice and consent to submitting fictional test responses for authorized review.','Submission received','Receipt','Sign out','Access unavailable. Ask Bhavé for a new invitation if needed.','Review your answers','Continue','Back'],
    es: ['Se requiere una invitación privada','Usa tu invitación individual para entrar en The Discovery.','Esta vista previa protegida solo admite datos ficticios de prueba. Todas las preguntas son opcionales. Tus respuestas se guardan para una revisión autorizada; no compartas información sensible.','Guardar borrador','Guardando…','Guardado en el servidor','No se guardó. Inténtalo de nuevo.','Enviar respuestas','Reconozco el aviso de privacidad de la vista previa y acepto enviar respuestas ficticias para su revisión autorizada.','Respuestas recibidas','Recibo','Cerrar sesión','Acceso no disponible. Pide a Bhavé una nueva invitación si es necesario.','Revisa tus respuestas','Continuar','Atrás'],
    fr: ['Invitation privée requise','Utilisez votre invitation individuelle pour accéder à The Discovery.','Cet aperçu protégé accepte uniquement des données fictives de test. Toutes les questions sont facultatives. Vos réponses sont enregistrées pour examen autorisé ; ne partagez aucune information sensible.','Enregistrer le brouillon','Enregistrement…','Enregistré sur le serveur','Non enregistré. Réessayez.','Envoyer les réponses','Je reconnais l’avis de confidentialité de cet aperçu et accepte de soumettre des réponses fictives pour examen autorisé.','Réponses reçues','Reçu','Se déconnecter','Accès indisponible. Demandez à Bhavé une nouvelle invitation si nécessaire.','Vérifiez vos réponses','Continuer','Retour'],
    ar: ['الدخول يتطلب دعوة خاصة','استخدم دعوتك الفردية للدخول إلى ذا ديسكفري.','هذه المعاينة المحمية تقبل بيانات اختبار خيالية فقط. جميع الأسئلة اختيارية. تحفظ إجاباتك للمراجعة المصرح بها؛ لا تشارك معلومات حساسة.','حفظ المسودة','جارٍ الحفظ…','تم الحفظ على الخادم','لم يتم الحفظ. حاول مرة أخرى.','إرسال الإجابات','أقر بإشعار خصوصية المعاينة وأوافق على تقديم إجابات اختبار خيالية للمراجعة المصرح بها.','تم استلام الإجابات','الإيصال','تسجيل الخروج','الدخول غير متاح. اطلب من بهافي دعوة جديدة عند الحاجة.','راجع إجاباتك','متابعة','رجوع'],
    zh: ['需要私人邀请','请使用您的个人邀请进入 The Discovery。','此受保护的预览仅接受虚构测试数据。所有问题均为选答。您的回答会保存供授权人员审阅；请勿分享敏感信息。','保存草稿','正在保存…','已保存到服务器','未保存，请重试。','提交回答','我已了解预览的隐私说明，并同意提交虚构测试回答供授权审阅。','已收到回答','回执','退出登录','无法访问。如有需要，请向 Bhavé 索取新邀请。','检查您的回答','继续','返回']
  };
  // The API selects the consent notice for the database receiving this submission.
  const notices = {
    en: ['Every question is optional. Your drafts and submitted answers are stored for private review by Bhavé. Share only what you feel comfortable sharing.', 'I consent to submitting my answers for private review by Bhavé.'],
    es: ['Cada pregunta es opcional. Tus borradores y respuestas enviadas se guardan para que Bhavé los revise en privado. Comparte solo lo que te resulte cómodo.', 'Doy mi consentimiento para enviar mis respuestas a Bhavé para su revisión privada.'],
    fr: ['Chaque question est facultative. Vos brouillons et vos réponses sont conservés pour que Bhavé puisse les lire en privé. Partagez ce que vous souhaitez.', 'Je consens à transmettre mes réponses à Bhavé pour une lecture privée.'],
    ar: ['كل سؤال اختياري. تُحفظ مسوداتك وإجاباتك المرسلة ليطّلع عليها بهافيه بشكل خاص. شارك فقط ما ترتاح لمشاركته.', 'أوافق على إرسال إجاباتي ليطّلع عليها بهافيه بشكل خاص.'],
    zh: ['每道题都可选答。你的草稿和提交的回答会保存，供 Bhavé 私下查阅。请只分享你愿意分享的内容。', '我同意提交我的回答，供 Bhavé 私下查阅。']
  };
  const welcome = {
  "en": {
    "headline": "Life Is in Motion.",
    "subhead": "Observe the life you’re already living.",
    "paragraphs": [
      "Every day, life is unfolding through your experiences, interactions, interests, and choices.",
      "Often, we’re so busy living that we don’t notice everything already present in our lives.",
      "The Discovery is an invitation to observe.",
      "Through five sections, you’ll explore your everyday experiences, what naturally captures your attention, what you enjoy, what you’ve learned, and the possibilities you may want to explore.",
      "There are no right or wrong answers. You don’t need a plan, a special talent, or an idea for something to create.",
      "Simply share what you notice about your life."
    ],
    "closing": "Observe first. Name later.",
    "begin": "Begin Your Discovery",
    "meta": "25 questions · 5 sections · At your own pace"
  },
  "es": {
    "headline": "La vida está en movimiento.",
    "subhead": "Observa la vida que ya estás viviendo.",
    "paragraphs": [
      "Cada día, tu vida se despliega en lo que vives, en tus encuentros, en lo que te interesa y en tus decisiones.",
      "A menudo, estamos tan ocupados viviendo que se nos escapa mucho de lo que ya está presente en nuestra vida.",
      "The Discovery es una invitación a observar.",
      "A lo largo de cinco secciones, explorarás tu día a día, lo que capta tu atención de forma natural, lo que disfrutas, lo que has aprendido y las posibilidades que te gustaría explorar.",
      "No hay respuestas correctas ni incorrectas. No necesitas un plan, un talento especial ni una idea para crear algo.",
      "Simplemente comparte lo que observas en tu vida."
    ],
    "closing": "Primero observa. Después, ponle nombre.",
    "begin": "Comienza tu recorrido",
    "meta": "25 preguntas · 5 secciones · A tu ritmo"
  },
  "fr": {
    "headline": "La vie est en mouvement.",
    "subhead": "Observez la vie que vous menez déjà.",
    "paragraphs": [
      "Chaque jour, votre vie prend forme au fil de vos expériences, de vos échanges, de vos centres d’intérêt et de vos choix.",
      "Souvent, le quotidien nous occupe tant qu’une partie de ce qui est déjà là nous échappe.",
      "The Discovery vous invite à observer.",
      "Au fil de cinq sections, vous explorerez votre quotidien, ce qui attire naturellement votre attention, ce que vous aimez, ce que vous avez appris et les possibilités que vous aimeriez explorer.",
      "Il n’y a pas de bonnes ou de mauvaises réponses. Vous n’avez besoin ni d’un plan, ni d’un talent particulier, ni d’une idée de projet.",
      "Partagez simplement ce que vous remarquez dans votre vie."
    ],
    "closing": "Observez d’abord. Les mots viendront ensuite.",
    "begin": "Commencer votre découverte",
    "meta": "25 questions · 5 sections · À votre rythme"
  },
  "ar": {
    "headline": "الحياة في حركة.",
    "subhead": "تأمّل حياتك كما تعيشها الآن.",
    "paragraphs": [
      "تتكشّف حياتك كل يوم من خلال تجاربك وتفاعلاتك واهتماماتك واختياراتك.",
      "غالبًا ما تشغلنا تفاصيل العيش عن ملاحظة كثير مما هو حاضر بالفعل في حياتنا.",
      "هذه الرحلة دعوة إلى الملاحظة.",
      "عبر خمسة أقسام، ستستكشف تجاربك اليومية، وما يلفت انتباهك بطبيعته، وما تستمتع به، وما تعلّمته، والإمكانات التي قد ترغب في استكشافها.",
      "لا توجد إجابات صحيحة أو خاطئة. لا تحتاج إلى خطة أو موهبة خاصة أو فكرة لصنع شيء ما.",
      "يكفي أن تشارك ما تلاحظه في حياتك."
    ],
    "closing": "لاحظ أولًا. سمِّ ما تلاحظه لاحقًا.",
    "begin": "ابدأ رحلة الاكتشاف",
    "meta": "٢٥ سؤالًا · ٥ أقسام · على مهل"
  },
  "zh": {
    "headline": "生活在不断展开。",
    "subhead": "观察你此刻正在过的生活。",
    "paragraphs": [
      "每一天，生活都在你的经历、与人的来往、兴趣和选择中展开。",
      "我们常常忙于过日子，忽略了生活里原本就有的许多事物。",
      "这段探索邀请你停下来观察。",
      "在五个部分中，你将回顾日常经历，看看什么会自然吸引你的注意、你喜欢什么、你学到了什么，以及你还想探索哪些可能。",
      "这里的回答没有对错。你无需制定计划、具备特殊才能，也无需事先想好要创造什么。",
      "只需分享你在生活中留意到的事。"
    ],
    "closing": "先观察，再命名。",
    "begin": "开始你的探索",
    "meta": "25 个问题 · 5 个部分 · 按自己的节奏进行"
  }
};
  const $ = id => document.getElementById(id);
  const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const p = $('portal'), status = $('status'), picker = $('display-language');
  const consoleMode = location.pathname.replace(/\/$/, '') === '/console';
  const admin = consoleMode || location.pathname.startsWith('/admin/');
  let locale='en', state=null, busy=false, dirty=false, timer, selectedId=null;
  function L(i) {
    if (state?.production && i === 2) return notices[locale][0];
    if (state?.production && i === 8) return notices[locale][1];
    return copy[locale][i];
  }
  const U = k => catalog[locale].ui[k];
  function message(s) { status.textContent=s; }
  async function api(action,body,query='') {
    const options={credentials:'same-origin',cache:'no-store',headers:{'Accept':'application/json'}};
    if(body!==undefined){options.method='POST';options.headers['Content-Type']='application/json';options.headers['X-Discovery-Request']='1';options.body=JSON.stringify(body);}
    const response=await fetch('/api/discovery/'+action+query,options);
    if(!response.ok) {
      const requestId=response.headers.get('X-Discovery-Request-Id');
      const error=new Error(String(response.status));
      if(requestId && /^[a-f0-9-]{36}$/.test(requestId)) error.reference=requestId;
      error.status=response.status;
      throw error;
    }return response.json();
  }
  function setLocale(next){if(!catalog[next])return;locale=next;document.documentElement.lang=next;document.documentElement.dir=catalog[next].direction;picker.value=next;const labels={en:'Display language',es:'Idioma de la interfaz',fr:'Langue d’affichage',ar:'لغة العرض',zh:'界面语言'};picker.setAttribute('aria-label',labels[next]);$('portal-header').textContent=`${U('headerCenter')} / ${U('headerDiscovery')}`;}
  function hideRail(){$('layout').classList.remove('participant-grid');$('rail').classList.add('hidden');$('rail-steps').replaceChildren();}
  function locked(){hideRail();p.innerHTML=`<div class="eyebrow">${esc(U('labelInvite'))}</div><h1>${esc(L(0))}</h1><p class="lead">${esc(L(1))}</p><p>${esc(L(12))}</p>`;}
  function button(id,label,primary=false){return `<button type="button" id="${id}" class="${primary?'primary-btn':'outline-btn'}">${esc(label)}</button>`;}
  function update(){dirty=true;message(L(4));clearTimeout(timer);timer=setTimeout(()=>save(),900);}
  async function save(){clearTimeout(timer);if(!state||state.receipt||!dirty)return true;if(busy)return false;busy=true;message(L(4));dirty=false;
    try{const snapshot={name:state.name,answer_language:state.answer_language,locale,answers:{...state.answers},step:state.step,version:state.version};const result=await api('draft',snapshot);state.version=result.version;message(dirty?L(4):L(5));return true;}
    catch{dirty=true;message(L(6));return false;}
    finally{busy=false;if(dirty)timer=setTimeout(()=>{if(status.textContent!==L(6))save();},1000);}
  }
  async function go(step){if(busy)return;state.step=step;dirty=true;await save();renderParticipant();p.focus();window.scrollTo(0,0);}
  async function showOptionalBook(receipt, language) {
    if (!document.querySelector('link[href="/discovery-assets/book-promo.css"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = '/discovery-assets/book-promo.css';
      document.head.append(css);
    }
    try {
      await import('/discovery-assets/book-promo.js');
      if (receipt.isConnected) window.DiscoveryBookPromo?.mount(receipt, language);
    } catch { /* The submission receipt can be read independently. */ }
  }
  function renderParticipant(){if(!state){locked();return;}const edition=state.questionnaire_version==='discovery-v2'?state.questionnaire[locale]:null;
    const sections=edition?edition.sections:state.questionnaire[locale];
    const answerKey=(i,j)=>(edition?'v2_':'')+'s'+(i+1)+'q'+(j+1);
    const paragraphs=text=>text.split('\n\n').map(part=>'<p>'+esc(part)+'</p>').join('');
    if(state.receipt){hideRail();p.innerHTML=`<div class="complete-mark">✓</div><h1>${esc(L(9))}</h1>${edition?paragraphs(edition.closing):''}<p>${esc(L(10))}: <b>${esc(state.receipt)}</b></p>${button('logout',L(11))}`;bindLogout();
      if (edition) {
        const reading = document.createElement('div');
        p.append(reading);
        void showOptionalBook(reading, locale);
      }
      return;}
    const steps=sections.map((s,i)=>`<button type="button" class="rail-step ${i===state.step?'active':''}" data-step="${i}" aria-current="${i===state.step?'step':'false'}">${i+1}. ${esc(s.title)}</button>`).join('');
    $('layout').classList.add('participant-grid');$('rail').classList.remove('hidden');$('rail-label').textContent=U('labelInvite');$('rail-title').innerHTML=U('railTitle');$('rail-description').textContent=U('railDescription');$('rail-note').textContent=L(2);$('rail-steps').setAttribute('aria-label',U('section'));$('rail-steps').innerHTML=steps;
    p.innerHTML=`<div class="eyebrow">${esc(U('labelInvitation'))}</div>`;
    if(state.step===-1){const intro=welcome[locale];
      if(edition){
        p.innerHTML+=`<header class="discovery-welcome"><h1>${esc(intro.headline)}</h1><p class="welcome-subhead">${esc(intro.subhead)}</p></header><div class="welcome-copy">${intro.paragraphs.map(t=>`<p>${esc(t)}</p>`).join('')}<p class="welcome-closing">${esc(intro.closing)}</p></div>`;
      }else{
        p.innerHTML+=`<div class="welcome-art"><span>${esc(U('motto'))}</span></div><h1>${U('welcomeTitle')}</h1><p class="lead">${esc(U('welcomeLead'))}</p>`;
      }
      p.innerHTML+=`<div class="panel-note">${esc(L(2))}</div><div class="form-grid"><div class="field"><label for="name">${esc(U('nameLabel'))} (${esc(U('optional'))})</label><input dir="auto" id="name" maxlength="120" value="${esc(state.name)}"></div><div class="field"><label for="language">${esc(U('languageLabel'))} (${esc(U('optional'))})</label><input dir="auto" id="language" maxlength="80" value="${esc(state.answer_language)}"></div></div><p>${esc(U('anyLanguage'))}</p><p>${esc(edition?intro.meta:U('questionCount'))}</p>${button('next',edition?intro.begin:U('begin'),true)}`;
      $('name').oninput=e=>{state.name=e.target.value;update();};$('language').oninput=e=>{state.answer_language=e.target.value;update();};$('next').onclick=()=>go(0);
    }else if(state.step<5){const section=sections[state.step];p.innerHTML+=`<div class="micro">${state.step+1} / 5</div><h1>${esc(section.title)}</h1><p class="lead">${esc(section.description)}</p>${section.questions.map((q,i)=>{const k=answerKey(state.step,i);return `<div class="question"><div class="question-head"><h3><label for="${k}">${esc(q)}</label></h3></div><textarea id="${k}" data-key="${k}" dir="auto" maxlength="6000" rows="4" placeholder="${esc(U('writePlaceholder'))}">${esc(state.answers[k]||'')}</textarea></div>`;}).join('')}<div class="action-row">${button('back',L(15))}${button('save',L(3))}${button('next',state.step===4?L(13):L(14),true)}</div>`;
      p.querySelectorAll('textarea[data-key]').forEach(el=>el.oninput=e=>{state.answers[e.target.dataset.key]=e.target.value;update();});$('back').onclick=()=>go(state.step-1);$('next').onclick=()=>go(state.step+1);$('save').onclick=()=>save();
    }else{p.innerHTML+=`<h1>${esc(L(13))}</h1><div class="panel-note">${esc(L(2))}</div>${sections.map((s,i)=>`<h2>${esc(s.title)}</h2>${s.questions.map((q,j)=>`<dl class="review-answer"><dt>${esc(q)}</dt><dd dir="auto" class="answered">${esc(state.answers[answerKey(i,j)]||U('notAnswered'))}</dd></dl>`).join('')}`).join('')}<label class="consent"><input type="checkbox" id="consent"><span>${esc(L(8))}</span></label><div class="action-row">${button('back',L(15))}${button('submit',L(7),true)}</div>`;
      $('submit').disabled=true;$('consent').onchange=e=>$('submit').disabled=!e.target.checked;$('back').onclick=()=>go(4);$('submit').onclick=async()=>{if(busy||!$('consent').checked)return;$('submit').disabled=true;if(!await save()){$('submit').disabled=false;return;}try{const r=await api('submit',{consent:true,version:state.version});state.receipt=r.receipt;renderParticipant();}catch{message(L(6));$('submit').disabled=false;}};
    }
    p.insertAdjacentHTML('beforeend',`<div class="portal-actions">${button('logout',L(11))}</div>`);bindLogout();$('rail-steps').querySelectorAll('[data-step]').forEach(el=>el.onclick=()=>go(Number(el.dataset.step)));
  }
  function bindLogout(){$('logout').onclick=async()=>{if(state&&!state.receipt&&!await save())return;try{await api('logout',{});state=null;locked();message('');}catch{message(L(6));}};}
  async function adminList(){try{const r=await api('admin-list');p.classList.add('portal-admin');p.innerHTML=`<div class="eyebrow">PRIVATE REVIEW</div><h1>The <em>Discovery</em> desk.</h1><p class="lead">Observe first. Name later.${r.production ? '' : ' Fictional preview records only.'}</p><div class="field"><label for="newname">Participant preferred name (optional)</label><input id="newname" maxlength="120"></div><div class="portal-actions">${button('invite','Create 30-day invitation',true)}${button('adminlogout','Sign out')}</div><div id="invitation"></div><div class="review-layout"><div class="glass-panel"><h2>Participants</h2>${r.records.map(x=>`<button class="submission-item" data-record="${esc(x.id)}"><strong dir="auto">${esc(x.name||'Unnamed participant')}</strong><span>${esc(x.questionnaire_version)} · ${x.submitted_at?'Submitted':'Draft'} · ${esc(x.locale)}</span><span>${x.submitted_at?esc(new Date(x.submitted_at).toLocaleDateString()):'Not submitted'} · ${Number.isInteger(x.answer_count)?esc(x.answer_count)+' answered':'—'} · ${x.expires_at?'Expires '+esc(new Date(x.expires_at).toLocaleDateString()):'No active invitation'}</span></button>`).join('')||'<p>No records yet.</p>'}</div><section class="glass-panel" id="record"><h2>Select a participant</h2></section></div>`;
      if (consoleMode) renderConsoleSummary(r.records);
      $('invite').onclick=async()=>{try{const r=await api('admin-invite',{name:$('newname').value,days:30});await adminList();showInvite(r.link);}catch{message('Invitation not created. Retry.');}};
      $('adminlogout').onclick=async()=>{await api('admin-logout',{});adminLogin();};p.querySelectorAll('[data-record]').forEach(el=>el.onclick=()=>adminRecord(el.dataset.record));
    }catch{adminLogin();}}
  function renderConsoleSummary(records) {
    const submitted=records.filter(record=>record.submitted_at);
    const awaiting=submitted.filter(record=>!record.reviewed_at);
    const drafts=records.filter(record=>!record.submitted_at);
    const summary=document.createElement('section');
    summary.className='console-summary';
    summary.innerHTML=`<div class="eyebrow">PRIVATE CONTROL CENTER</div><h1>Bhavé’s Lab</h1><nav aria-label="Modules" class="console-modules"><a href="/console" aria-current="page">Discovery</a><a href="/academy/student">Academy operations</a><span>Books · Planned</span><span>Sessions · Planned</span><span>Content · Planned</span><span>Agent Operations · Planned</span><span>Business Intelligence · Planned</span></nav><div class="console-metrics"><div><strong>${submitted.length}</strong><span>Submitted</span></div><div><strong>${awaiting.length}</strong><span>Awaiting review</span></div><div><strong>${drafts.length}</strong><span>Drafts</span></div></div><h2>Discovery</h2><p>Recent submissions</p><div class="console-recent"></div>`;
    const recent=summary.querySelector('.console-recent');
    submitted.sort((a,b)=>new Date(b.submitted_at)-new Date(a.submitted_at)).slice(0,5).forEach(record=>{
      const row=document.createElement('button');
      row.type='button';
      row.className='submission-item';
      row.innerHTML=`<strong dir="auto">${esc(record.name||'Unnamed participant')}</strong><span>${esc(new Date(record.submitted_at).toLocaleDateString())} · ${record.reviewed_at?'Reviewed':'Awaiting review'}</span>`;
      row.onclick=()=>{adminRecord(record.id);$('record').scrollIntoView({block:'start'});};
      recent.append(row);
    });
    if(!submitted.length) recent.textContent='No submissions yet.';
    p.prepend(summary);
  }
  function showInvite(link) {
    const area = $('invitation');
    area.innerHTML = '<p><a class="primary-btn" target="_blank" rel="noopener noreferrer">Open participant welcome</a></p><label for="invite-link">Private invitation link for this participant</label><input class="portal-invite" id="invite-link" readonly>';
    area.querySelector('a').href = link;
    $('invite-link').value = link;
    const controls=document.createElement('div');
    controls.className='portal-actions';
    controls.innerHTML=button('copy-invitation','Copy link',true)+button('share-invitation','Share')+button('download-invitation','Download QR code');
    area.append(controls);
    const field=$('invite-link');
    $('copy-invitation').onclick=async()=>{
      try { await navigator.clipboard.writeText(link); message('Invitation link copied.'); }
      catch {
        field.focus(); field.select(); field.setSelectionRange(0,field.value.length);
        let copied=false;
        try { copied=document.execCommand('copy'); } catch {}
        message(copied?'Invitation link copied.':'Link selected. Choose Copy.');
      }
    };
    const share=$('share-invitation');
    share.hidden=typeof navigator.share!=='function' || (navigator.canShare && !navigator.canShare({url:link}));
    share.onclick=async()=>{
      try { await navigator.share({url:link}); }
      catch(error){ if(error.name!=='AbortError')message('Sharing unavailable. Use Copy link.'); }
    };
    if(window.DiscoveryQr){
      const qr=new window.DiscoveryQr(-1,0);
      qr.addData(link); qr.make();
      const modules=qr.getModuleCount(),size=modules+8;
      const paths=[];
      for(let row=0;row<modules;row++)for(let col=0;col<modules;col++){
        if(qr.isDark(row,col))paths.push('M'+(col+4)+' '+(row+4)+'h1v1h-1z');
      }
      const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="320" height="320" role="img" aria-label="Private participant invitation QR code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d="'+paths.join('')+'"/></svg>';
      area.insertAdjacentHTML('beforeend',svg);
      $('download-invitation').onclick=()=>{
        const a=document.createElement('a');
        const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
        a.href=url; a.download='discovery-invitation.svg'; a.click();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
      };
    }else $('download-invitation').hidden=true;
    message('');
  }
  async function adminRecord(id){$('invitation').replaceChildren();selectedId=id;try{const {record,notes,questions,answer_count}=await api('admin-record',undefined,'?id='+encodeURIComponent(id));if(selectedId!==id)return;const el=$('record');el.innerHTML=`<h2 dir="auto">${esc(record.name||'Unnamed participant')}</h2><p>${esc(record.questionnaire_version)} · ${record.submitted_at?'Submitted':'Draft'} · ${answer_count} / ${questions.length} answered</p><p>Answer language: ${esc(record.answer_language)} · ${esc(record.locale)}</p><div class="portal-actions">${button('share-again','Share existing invitation')}${button('reissue','Reissue invitation')}${button('revoke','Revoke access')}${button('export','Export JSON')}${button('reviewed','Mark reviewed')}</div>${questions.map((q,i)=>(i===0||q.section!==questions[i-1].section?'<h3 dir="auto">'+esc(q.section)+'</h3>':'')+`<dl class="review-answer"><dt dir="auto">${esc(q.prompt)}</dt><dd dir="auto" class="answered">${esc(record.answers[q.id]||'Not answered')}</dd></dl>`).join('')}<h3>Reviewer notes</h3>${notes.map(n=>`<dl class="review-answer"><dt>${esc(n.kind)} · ${esc(n.created_at)}</dt><dd dir="auto">${esc(n.content)}</dd></dl>`).join('')}<label for="kind">Note type</label><select id="kind"><option>observation</option><option>interpretation</option><option>follow_up</option><option>confirmed_decision</option></select><label for="note">Reviewer note</label><textarea id="note" maxlength="6000" rows="4" dir="auto"></textarea>${button('addnote','Save note',true)}<div class="portal-actions">${button('delete','Delete participant')}</div>`;
      $('share-again').onclick=async()=>{
        try{const r=await api('admin-share',{id});if(selectedId===id){showInvite(r.link);$('copy-invitation').focus();}}
        catch(error){if(selectedId===id)message(error.status===410?'No unused, active invitation for this participant.':error.status===409?'This link cannot be recovered here. Use Reissue invitation for a replacement.':'Unable to retrieve the invitation.');}
      };
      const action=async (name,body={})=>{await api(name,{id,...body});await adminRecord(id);};$('reissue').onclick=async()=>{if(!confirm('Revoke existing links and issue a fresh invitation?'))return;const r=await api('admin-invite',{participantId:id,days:30});showInvite(r.link);};$('revoke').onclick=()=>{if(confirm('Revoke access?'))action('admin-revoke');};$('reviewed').onclick=()=>action('admin-reviewed');$('addnote').onclick=()=>action('admin-note',{kind:$('kind').value,content:$('note').value});$('delete').onclick=async()=>{if(confirm('Permanently delete this fictional participant and their answers?')){await api('admin-delete',{id});await adminList();}};$('export').onclick=async()=>{const r=await api('admin-export',undefined,'?id='+encodeURIComponent(id));const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}));a.href=url;a.download=record.questionnaire_version+'-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
    }catch{message('Unable to load this record.');}}
  function adminLogin(){p.innerHTML=`<div class="eyebrow">PRIVATE REVIEW</div><h1>Authorized reviewer access</h1><form id="login"><div class="field"><label for="admin-token">Reviewer credential</label><input id="admin-token" type="password" autocomplete="current-password" required maxlength="128"></div><button class="primary-btn" type="submit">Sign in</button></form>`;$('login').onsubmit=async e=>{e.preventDefault();const token=$('admin-token').value;$('admin-token').value='';try{await api('admin-login',{token});await adminList();}catch(error){message(error.reference ? 'Access unavailable. HTTP '+error.status+' · Reference '+error.reference : 'Access unavailable.');}};}
  const inviteRoute=/^\/(?:i|discovery\/invite)\/?$/.test(location.pathname);
  const fragmentToken=inviteRoute ? new URLSearchParams(location.hash.slice(1)).get('token') : null;
  const validToken=value=>/^(?:[A-Za-z0-9_-]{22}|[A-Za-z0-9_-]{43})$/.test(value || '');
  let invitationCode=validToken(fragmentToken)?fragmentToken:'', opening=false, openingFailed=false, languageChosen=false;
  const entryCopy={
    en:['Open invitation','Private invitation code','If the link arrived without its code, paste the part after #token= here.'],
    es:['Abrir invitación','Código de invitación privada','Si el enlace llegó sin el código, pega aquí lo que sigue a #token=.'],
    fr:['Ouvrir l’invitation','Code d’invitation privée','Si le lien est arrivé sans son code, collez ici la partie après #token=.'],
    ar:['فتح الدعوة','رمز الدعوة الخاصة','إذا وصل الرابط دون الرمز، ألصق هنا الجزء الذي يلي ‎#token=‎.'],
    zh:['打开邀请','私人邀请码','如果链接缺少邀请码，请在这里粘贴 #token= 后面的部分。']
  };
  function renderInvitation(){
    if(opening)return;
    hideRail();
    const [open,label,help]=entryCopy[locale];
    p.innerHTML=`<div class="eyebrow">${esc(U('labelInvite'))}</div><h1>${esc(L(0))}</h1><p class="lead">${esc(L(1))}</p><form id="open-invitation"><div class="field" id="invitation-code-field"><label for="invitation-code">${esc(label)}</label><input id="invitation-code" dir="ltr" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="invitation-code-help" maxlength="43"><p id="invitation-code-help">${esc(help)}</p></div><button class="primary-btn" type="submit">${esc(open)}</button></form>`;
    const field=$('invitation-code');
    field.value=invitationCode;
    $('invitation-code-field').hidden=!!invitationCode&&!openingFailed;
    field.oninput=()=>{invitationCode=field.value.trim();};
    $('open-invitation').onsubmit=async e=>{
      e.preventDefault();
      if(opening)return;
      if(!validToken(invitationCode)){message(L(12));return;}
      opening=true;
      const submit=e.currentTarget.querySelector('button');submit.disabled=true;field.disabled=true;
      message('');
      try {
        await api('redeem',{token:invitationCode});
        const opened=await api('session');
        if(location.hash)history.replaceState(null,'',location.pathname+location.search);
        invitationCode='';
        state=opened;
        setLocale(languageChosen?locale:state.locale);
        renderParticipant();
      } catch(error) {
        openingFailed=true;
        message(error.reference?L(12)+' · '+error.reference:L(12));
      } finally {
        opening=false;
        if(openingFailed&&!state)renderInvitation();
      }
    };
  }
  picker.onchange=()=>{languageChosen=true;setLocale(picker.value);if(!admin){if(state){if(!state.receipt)update();renderParticipant();}else if(inviteRoute)renderInvitation();else locked();}};
  window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue='';}});
  window.addEventListener('pageshow',e=>{if(e.persisted){state=null;location.reload();}});
  (async()=>{if(admin){picker.hidden=true;await adminList();return;}
    if(invitationCode){renderInvitation();return;}
    try{state=await api('session');setLocale(languageChosen?locale:state.locale);renderParticipant();}
    catch{if(inviteRoute)renderInvitation();else locked();}
  })();
})();
