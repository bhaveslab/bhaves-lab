import { readQuestionnaires } from '../api/_lib/discovery/questionnaires.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomBytes, randomUUID, createHash, createHmac } from 'node:crypto';
import { handle } from '../api/discovery-handler.ts';

// Use an embedded, disposable PostgreSQL-compatible test database. No hosted DB.
for (const target of ['preview','production']) test('Discovery '+target+' lifecycle, access controls and Unicode persistence', async () => {
  const {PGlite}=await import(process.env.PGLITE_TEST_MODULE);
  const db=new PGlite();await db.exec(await readFile(new URL('../db/discovery.sql',import.meta.url),'utf8'));
  const credential=randomBytes(32).toString('base64url');const origin=target==='production'?'https://www.bhaveslab.com':'https://discovery.example.test';
  Object.assign(process.env,{VERCEL_ENV:'preview',DISCOVERY_PREVIEW_ENABLED:'true',DISCOVERY_DATABASE_URL:'postgresql://local-test.invalid/test',DISCOVERY_ORIGIN:origin,DISCOVERY_ADMIN_TOKEN_HASH:createHash('sha256').update(credential).digest('hex'),DISCOVERY_RATE_SALT:randomBytes(32).toString('hex')});
  if(target==='production') {
    process.env.VERCEL_ENV='production';
    process.env.DISCOVERY_PROD_ENABLED='true';
    process.env.DISCOVERY_PROD_DATABASE_URL='postgresql://isolated-test.invalid/test';
    process.env.DISCOVERY_PROD_ADMIN_TOKEN_HASH=createHash('sha256').update(credential).digest('hex');
    process.env.DISCOVERY_PROD_RATE_SALT=randomBytes(32).toString('hex');
    delete process.env.DISCOVERY_DATABASE_URL;
    delete process.env.DISCOVERY_ADMIN_TOKEN_HASH;
    delete process.env.DISCOVERY_RATE_SALT;
  }
  const connect=async()=>({async query(sql,values=[]){const r=await db.query(sql,values);return {rows:r.rows,rowCount:r.rows.length||r.affectedRows||0};},release(){}});
  async function call(action,{body,cookie,query={},requestOrigin=origin,expected=200}={}){
    const headers={};let code,payload;const res={setHeader(k,v){headers[k]=v;},removeHeader(k){delete headers[k];},status(s){code=s;return this;},json(p){payload=p;return this;}};
    await handle({query:{action,...query},method:body===undefined?'GET':'POST',headers:{cookie:cookie||'',origin:requestOrigin,'x-discovery-request':'1','content-type':'application/json'},socket:{remoteAddress:'127.0.0.1'},body},res,connect);
    assert.equal(code,expected,`${action}: ${JSON.stringify(payload)}`);assert.equal(headers['Cache-Control'],'no-store, private');return {payload,cookie:headers['Set-Cookie']?.split(';')[0],headers};
  }
  try {
    await call('session',{expected:401});await call('admin-list',{expected:401});
    await call('admin-login',{body:{token:credential},requestOrigin:'https://other.example.test',expected:403});
    const admin=await call('admin-login',{body:{token:credential}});assert.match(admin.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict/);
    const a=await call('admin-invite',{cookie:admin.cookie,body:{name:'Fictional A',days:30}});const b=await call('admin-invite',{cookie:admin.cookie,body:{name:'Fictional B',days:1}});
    await call('admin-share',{body:{id:a.payload.id},expected:401});
    const shared=await call('admin-share',{cookie:admin.cookie,body:{id:a.payload.id}});
    assert.equal(shared.payload.link,a.payload.link);
    assert.notEqual(shared.payload.link,b.payload.link);
    const legacyId=randomUUID();
    await db.query("INSERT INTO discovery.participant(id,name,answers) VALUES ($1,'Fictional V1',$2)",[legacyId,JSON.stringify({s1q1:'Original answer'})]);
    const legacyInviteId=randomUUID();
    const legacySalt=target==='production'?process.env.DISCOVERY_PROD_RATE_SALT:process.env.DISCOVERY_RATE_SALT;
    const legacyToken=createHmac('sha256',legacySalt).update('discovery/invitation/v1\0'+origin+'\0'+legacyInviteId).digest('base64url');
    await db.query("INSERT INTO discovery.invite(id,participant_id,token_hash,expires_at) VALUES ($1,$2,$3,now()+interval '1 day')",[legacyInviteId,legacyId,createHash('sha256').update(legacyToken).digest('hex')]);
    const legacyShare=await call('admin-share',{cookie:admin.cookie,body:{id:legacyId}});
    assert.equal(legacyShare.payload.link,origin+'/discovery/invite#token='+legacyToken);
    const legacySession=await call('redeem',{body:{token:legacyToken}});
    const v1=await call('session',{cookie:legacySession.cookie});assert.equal(v1.payload.questionnaire_version,'discovery-v1');
    const original=await call('admin-export',{cookie:admin.cookie,query:{id:legacyId}});
    assert.equal(original.payload.questions.length,20);
    assert.equal(original.payload.questions[0].prompt,readQuestionnaires().v1.en[0].questions[0]);
    assert.equal(original.payload.record.answers.s1q1,'Original answer');
    const shortUrl=new URL(a.payload.link);assert.equal(shortUrl.pathname,'/i');
    const token=shortUrl.hash.slice(7);assert.equal(token.length,22);
    assert.equal(Buffer.from(token,'base64url').length,16);
    const participant=await call('redeem',{body:{token}});await call('redeem',{body:{token},expected:403});
    const reopened=await call('redeem',{body:{token},cookie:participant.cookie});assert.equal(reopened.cookie,undefined);
    await call('redeem',{body:{token},cookie:legacySession.cookie,expected:403});
    await call('admin-share',{cookie:admin.cookie,body:{id:a.payload.id},expected:410});

    await call('admin-list',{cookie:participant.cookie,expected:401});
    const draft={name:'اختبار',answer_language:'العربية 中文 Español',locale:'ar',answers:Object.fromEntries(Array.from({length:25},(_,i)=>['v2_s'+(1+Math.floor(i/5))+'q'+(1+i%5),'こんにちは — مرحبا — 你好 — café '+i])),step:2,version:0};
    await call('draft',{cookie:legacySession.cookie,body:draft,expected:400});
    await call('draft',{cookie:legacySession.cookie,body:{...draft,answers:{s1q1:'Original answer'}}});
    await call('draft',{cookie:participant.cookie,body:{...draft,answers:{s1q1:'Wrong edition'}},expected:400});
    const saved=await call('draft',{cookie:participant.cookie,body:draft});assert.equal(saved.payload.version,1);
    await call('draft',{cookie:participant.cookie,body:draft,expected:409});
    await call('draft',{cookie:participant.cookie,body:{...draft,version:1,answers:{unrecognized:'Fictional'}},expected:400});
    const resumed=await call('session',{cookie:participant.cookie});assert.deepEqual(resumed.payload.answers,draft.answers);assert.equal(resumed.payload.locale,'ar');
    const replacement=await call('admin-invite',{cookie:admin.cookie,body:{participantId:a.payload.id,days:10}});await call('session',{cookie:participant.cookie,expected:403});
    const resumedSession=await call('redeem',{body:{token:new URL(replacement.payload.link).hash.slice(7)}});assert.deepEqual((await call('session',{cookie:resumedSession.cookie})).payload.answers,draft.answers);
    const other=await call('redeem',{body:{token:new URL(b.payload.link).hash.slice(7)}});assert.deepEqual((await call('session',{cookie:other.cookie})).payload.answers,{});
    await call('submit',{cookie:other.cookie,body:{consent:true,version:0}});
    await call('submit',{cookie:resumedSession.cookie,body:{consent:false,version:1},expected:400});
    const first=await call('submit',{cookie:resumedSession.cookie,body:{consent:true,version:1}});const second=await call('submit',{cookie:resumedSession.cookie,body:{consent:true,version:1}});assert.equal(first.payload.receipt,second.payload.receipt);
    await call('draft',{cookie:resumedSession.cookie,body:{...draft,version:1},expected:409});
    await call('admin-note',{cookie:admin.cookie,body:{id:a.payload.id,kind:'observation',content:'Fictional observation'}});
    await call('admin-reviewed',{cookie:admin.cookie,body:{id:a.payload.id}});
    const exported=await call('admin-export',{cookie:admin.cookie,query:{id:a.payload.id}});assert.deepEqual(exported.payload.record.answers,draft.answers);assert.equal(exported.payload.notes[0].kind,'observation');assert.equal(exported.payload.answer_count,25);assert.equal(exported.payload.questions.length,25);assert.equal(exported.payload.questionnaire_version,'discovery-v2');assert.equal(exported.payload.questions[24].id,'v2_s5q5');
    await call('admin-revoke',{cookie:admin.cookie,body:{id:b.payload.id}});await call('session',{cookie:other.cookie,expected:403});
    const expired=await call('admin-invite',{cookie:admin.cookie,body:{name:'Fictional expired',days:1}});
    await db.query("UPDATE discovery.invite SET expires_at=now()-interval '1 second' WHERE participant_id=$1",[expired.payload.id]);
    await call('admin-share',{cookie:admin.cookie,body:{id:expired.payload.id},expected:410});
    await call('redeem',{body:{token:new URL(expired.payload.link).hash.slice(7)},expected:403});
    const secrets=await db.query('SELECT token_hash FROM discovery.invite');assert.ok(secrets.rows.every(r=>/^[a-f0-9]{64}$/.test(r.token_hash)&&r.token_hash!==token));
    await call('admin-delete',{cookie:admin.cookie,body:{id:a.payload.id}});await call('admin-record',{cookie:admin.cookie,query:{id:a.payload.id},expected:404});
    const stored=await db.query('SELECT count(*)::int AS count FROM discovery.audit');assert.ok(stored.rows[0].count>5);
    process.env.VERCEL_ENV='production';delete process.env.DISCOVERY_PROD_DATABASE_URL;await call('session',{expected:503});
  } finally {await db.close();}
});
