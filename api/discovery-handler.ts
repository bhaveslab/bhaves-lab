import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import { attachDatabasePool } from '@vercel/functions';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
import { readQuestionnaires } from './_lib/discovery/questionnaires.mjs';
const { v1, v2 } = readQuestionnaires();

function questionList(version: string, locale: string) {
  assert(version === 'discovery-v1' || version === 'discovery-v2', 409);
  const language = locale as keyof typeof v2;
  const sections = version === 'discovery-v2' ? v2[language].sections : v1[language];
  const prefix = version === 'discovery-v2' ? 'v2_' : '';
  return sections.flatMap((section,i) => section.questions.map((prompt,j) => ({
    id: prefix + 's' + (i+1) + 'q' + (j+1), section: section.title, prompt
  })));
}
const languages = new Set(['en','es','fr','ar','zh']);
const participantCookie = 'discovery_participant';
const adminCookie = 'discovery_admin';
class Failure extends Error { constructor(public status: number) { super(String(status)); } }
const assert = (condition: unknown, status=400) => { if (!condition) throw new Failure(status); };
const uuid = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const clean = (value: unknown, max: number) => { assert(typeof value === 'string' && value.length <= max); return value as string; };
const exact = (body: Record<string,unknown>, allowed: string[]) => assert(Object.keys(body).every(k=>allowed.includes(k)));
let pool: Pool | undefined;
function production() { return process.env.VERCEL_ENV === 'production'; }
function connection() { return production() ? process.env.DISCOVERY_PROD_DATABASE_URL : process.env.DISCOVERY_DATABASE_URL; }
function reviewerHash() { return production() ? process.env.DISCOVERY_PROD_ADMIN_TOKEN_HASH : process.env.DISCOVERY_ADMIN_TOKEN_HASH; }
function rateSalt() { return production() ? process.env.DISCOVERY_PROD_RATE_SALT : process.env.DISCOVERY_RATE_SALT; }
function requestOrigin(req: VercelRequest) {
  const deployment = process.env.VERCEL_URL;
  const deploymentOrigin = deployment && /^[a-z0-9-]+\.vercel\.app$/.test(deployment) ? 'https://' + deployment : '';
  if (production()) {
    const liveOrigin = 'https://www.bhaveslab.com';
    return deploymentOrigin && req.headers.host === deployment ? deploymentOrigin : liveOrigin;
  }
  return process.env.DISCOVERY_ORIGIN || deploymentOrigin;
}
function configured(origin: string) {
  const enabled = production() ? process.env.DISCOVERY_PROD_ENABLED === 'true' :
    process.env.VERCEL_ENV === 'preview' && process.env.DISCOVERY_PREVIEW_ENABLED === 'true';
  try { const parsed = new URL(origin); if (parsed.protocol !== 'https:' || parsed.origin !== origin) return false; }
  catch { return false; }
  return enabled && !!connection() && /^[a-f0-9]{64}$/.test(reviewerHash() || '') && (rateSalt()?.length || 0) >= 32;
}
function databaseUrl(){const url=new URL(connection()!);assert(url.protocol==='postgresql:' && !!url.username && !!url.password && !!url.pathname.slice(1),503);url.search='?sslmode=verify-full';url.hash='';return url.toString();}
// Reconstruct a new invitation only on its issuing origin. The database retains only its digest.
function invitationToken(inviteId:string, origin:string) {
  return createHmac('sha256', rateSalt()!).update('discovery/invitation/v1\0'+origin+'\0'+inviteId).digest('base64url');
}
function shortInvitationToken(inviteId:string, origin:string) {
  return createHmac('sha256', rateSalt()!)
    .update('discovery/invitation/short/v1\0'+origin+'\0'+inviteId)
    .digest().subarray(0,16).toString('base64url');
}
function cookie(name:string, token:string, ttl:number) {
  return `${name}=${token}; Path=/api/discovery; HttpOnly; Secure; SameSite=Strict; Max-Age=${ttl}`;
}
function readCookie(req:VercelRequest,name:string) {
  return (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1) || '';
}
async function audit(c:PoolClient,actor:string,action:string,id:string|null=null) {
  await c.query('INSERT INTO discovery.audit (id,actor,action,record_id) VALUES ($1,$2,$3,$4)',[randomUUID(),actor,action,id]);
}
async function rate(c:PoolClient, bucket:string, max:number) {
  const result=await c.query(`INSERT INTO discovery.rate_limit VALUES ($1,now(),1)
    ON CONFLICT (bucket) DO UPDATE SET window_start=CASE WHEN discovery.rate_limit.window_start<now()-interval '10 minutes' THEN now() ELSE discovery.rate_limit.window_start END,
    attempts=CASE WHEN discovery.rate_limit.window_start<now()-interval '10 minutes' THEN 1 ELSE discovery.rate_limit.attempts+1 END RETURNING attempts`,[bucket]);
  // Rate updates are committed independently of application transactions.
  assert(result.rows[0].attempts<=max,429);
}
async function session(c:PoolClient,req:VercelRequest,role:'participant'|'admin') {
  const token=readCookie(req,role==='admin'?adminCookie:participantCookie);
  assert(/^[A-Za-z0-9_-]{43}$/.test(token),401);
  const r=await c.query(`SELECT s.invite_id,i.participant_id FROM discovery.session s LEFT JOIN discovery.invite i ON i.id=s.invite_id
    WHERE s.token_hash=$1 AND s.role=$2 AND s.expires_at>now()
    AND (s.role='admin' OR (i.revoked_at IS NULL AND i.expires_at>now()))`,[hash(token),role]);
  assert(r.rowCount===1,403);return r.rows[0];
}
async function newSession(c:PoolClient,res:VercelResponse,role:'participant'|'admin',invite:string|null) {
  const token=secret(),ttl=role==='admin'?3600:86400;
  await c.query('INSERT INTO discovery.session VALUES ($1,$2,$3, now()+($4::integer * interval \'1 second\'))',[hash(token),role,invite,ttl]);
  res.setHeader('Set-Cookie',cookie(role==='admin'?adminCookie:participantCookie,token,ttl));
}
function draft(body:Record<string,unknown>, version:string) {
  exact(body,['name','answer_language','locale','answers','step','version']);
  assert(languages.has(String(body.locale)) && Number.isInteger(body.step) && Number(body.step)>=-1 && Number(body.step)<=5 && Number.isInteger(body.version) && Number(body.version)>=0);
  const answers=body.answers as Record<string,unknown>;
  assert(answers && typeof answers==='object' && !Array.isArray(answers));
  const keys = new Set(questionList(version,'en').map(q=>q.id));
  for (const [k,v] of Object.entries(answers)) { assert(keys.has(k));clean(v,6000); }
  return [clean(body.name,120),clean(body.answer_language,80),body.locale,JSON.stringify(answers),body.step,body.version];
}
let identityChecked = false;
export async function handle(req:VercelRequest,res:VercelResponse,connect?:()=>Promise<PoolClient>) {
  res.setHeader('Cache-Control','no-store, private');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  const requestId = randomUUID();
  res.setHeader('X-Discovery-Request-Id', requestId);
  let stage = 'configuration';
  function logFailure(status: number, error?: unknown) {
    if (process.env.VERCEL_ENV !== 'preview') return;
    const knownCodes = new Set(['28P01','3D000','42P01','42501','ECONNRESET','ETIMEDOUT','ENOTFOUND','UNABLE_TO_VERIFY_LEAF_SIGNATURE']);
    const code = error instanceof Error && 'code' in error && knownCodes.has(String(error.code)) ? String(error.code) : undefined;
    console.warn(JSON.stringify({event:'discovery_request_failed',requestId,stage,status,code}));
  }
  const origin = requestOrigin(req);
  const reviewerActor = production() ? 'reviewer' : 'preview-admin';
  if(!configured(origin)) {logFailure(503);return res.status(503).json({error:'unavailable',requestId});}
  let c:PoolClient|undefined;let inTransaction=false;
  try {
    stage='routing';
    const action=String(req.query.action||'');
    const readActions=new Set(['session','admin-list','admin-record','admin-export']);
    const read=readActions.has(action);
    assert(req.method===(read?'GET':'POST'),405);
    stage='origin';
    if(!read){assert(req.headers.origin===origin && req.headers['x-discovery-request']==='1',403);assert(String(req.headers['content-type']).startsWith('application/json'),415);}
    const body=(req.body||{}) as Record<string,unknown>;
    assert(typeof body==='object'&&!Array.isArray(body)&&Buffer.byteLength(JSON.stringify(body))<=600000,413);
    stage='database_connection';
    if(connect)c=await connect();else {if(!pool){pool=new Pool({connectionString:databaseUrl(),ssl:{rejectUnauthorized:true},max:3,connectionTimeoutMillis:5000,statement_timeout:5000});attachDatabasePool(pool);}c=await pool.connect();}
    // Emit one identity check per cold preview instance, solely to internal runtime logs.
    if (!connect && process.env.VERCEL_ENV === 'preview' && !identityChecked) {
      const identity = await c.query(`SELECT current_user AS role, session_user AS login,
        has_schema_privilege(current_user,'discovery','CREATE') AS schema_create,
        has_table_privilege(current_user,'discovery.participant','TRUNCATE') AS participant_truncate,
        has_table_privilege(current_user,'discovery.participant','DELETE') AS participant_delete,
        has_table_privilege(current_user,'discovery.session','INSERT') AS session_insert,
        pg_has_role(current_user,(SELECT relowner FROM pg_class WHERE oid='discovery.participant'::regclass),'USAGE') AS participant_owner`);
      console.info(JSON.stringify({event:'discovery_preview_identity',requestId,...identity.rows[0]}));
      identityChecked = true;
    }
    const ip=String(req.headers['x-real-ip']||req.socket.remoteAddress||'unknown');
    stage='rate_limit';
    await rate(c,hash(rateSalt()+':'+ip+':'+(action==='redeem'||action==='admin-login'?'login':'request')),action==='redeem'||action==='admin-login'?12:300);
    await c.query('BEGIN');inTransaction=true;
    stage='authorization';
    let output:unknown;
    if(action==='redeem'){
      exact(body,['token']);const token=clean(body.token,43);assert(/^(?:[A-Za-z0-9_-]{22}|[A-Za-z0-9_-]{43})$/.test(token),403);
      const r=await c.query(`UPDATE discovery.invite SET redeemed_at=now() WHERE token_hash=$1 AND revoked_at IS NULL AND redeemed_at IS NULL AND expires_at>now() RETURNING id,participant_id`,[hash(token)]);
      if(r.rowCount===1){
        await newSession(c,res,'participant',r.rows[0].id);await audit(c,'participant','redeem',r.rows[0].participant_id);
      }else{
        // Opening the original link again must not mint a session. Allow only
        // the existing, unexpired browser session for this exact invitation.
        const browserToken=readCookie(req,participantCookie);
        assert(/^[A-Za-z0-9_-]{43}$/.test(browserToken),403);
        const resumed=await c.query(`SELECT 1 FROM discovery.session s JOIN discovery.invite i ON i.id=s.invite_id
          WHERE s.role='participant' AND s.token_hash=$1 AND i.token_hash=$2 AND s.expires_at>now()
          AND i.redeemed_at IS NOT NULL AND i.revoked_at IS NULL AND i.expires_at>now()`,[hash(browserToken),hash(token)]);
        assert(resumed.rowCount===1,403);
      }
      output={ok:true};
    }else if(action==='admin-login'){
      stage='reviewer_credential_format';
      exact(body,['token']);
      const value=clean(body.token,128).trim();
      assert(/^[A-Za-z0-9_-]{43}$/.test(value),403);
      stage='reviewer_credential_digest';
      assert(timingSafeEqual(Buffer.from(hash(value),'hex'),Buffer.from(reviewerHash()!,'hex')),403);
      stage='reviewer_session';
      await newSession(c,res,'admin',null);await audit(c,reviewerActor,'login');output={ok:true};
    }else if(action.startsWith('admin-')){
      await session(c,req,'admin');
      if(action==='admin-list') {output={production:production(),records:(await c.query(`SELECT p.id,p.questionnaire_version,p.name,p.locale,p.answer_language,p.updated_at,p.submitted_at,p.reviewed_at,(SELECT count(*)::int FROM jsonb_each_text(p.answers) a WHERE btrim(a.value)<>\x27\x27) AS answer_count,(SELECT max(expires_at) FROM discovery.invite i WHERE i.participant_id=p.id AND revoked_at IS NULL) AS expires_at FROM discovery.participant p ORDER BY p.created_at DESC LIMIT 500`)).rows};await audit(c,reviewerActor,'list');}
      else if(action==='admin-invite'){
        exact(body,['name','participantId','days']);assert(Number.isInteger(body.days)&&Number(body.days)>=1&&Number(body.days)<=30);
        let id:string=randomUUID();if(body.participantId){assert(uuid(body.participantId));id=String(body.participantId);assert((await c.query('SELECT id FROM discovery.participant WHERE id=$1 FOR UPDATE',[id])).rowCount===1,404);await c.query('UPDATE discovery.invite SET revoked_at=now() WHERE participant_id=$1 AND revoked_at IS NULL',[id]);}else await c.query('INSERT INTO discovery.participant(id,name,questionnaire_version) VALUES ($1,$2,$3)',[id,clean(body.name??'',120),'discovery-v2']);
        const inviteId=randomUUID();const linkOrigin=origin;
        const token=shortInvitationToken(inviteId,linkOrigin);await c.query(`INSERT INTO discovery.invite(id,participant_id,token_hash,expires_at) VALUES ($1,$2,$3,now()+($4::integer * interval '1 day'))`,[inviteId,id,hash(token),body.days]);await audit(c,reviewerActor,'invite',id);output={id,link:linkOrigin+'/i#token='+token};
      }else if(action==='admin-logout'){exact(body,[]);await c.query('DELETE FROM discovery.session WHERE token_hash=$1',[hash(readCookie(req,adminCookie))]);res.setHeader('Set-Cookie',cookie(adminCookie,'',0));output={ok:true};}
      else {
        const id=read?req.query.id:body.id;assert(uuid(id));const p=await c.query('SELECT * FROM discovery.participant WHERE id=$1 FOR UPDATE',[id]);assert(p.rowCount===1,404);
        if(action==='admin-record'||action==='admin-export'){const notes=(await c.query('SELECT kind,content,created_at FROM discovery.note WHERE participant_id=$1 ORDER BY created_at',[id])).rows;const record=p.rows[0];
          const questions=questionList(record.questionnaire_version,record.locale);
          output={record,notes,questionnaire_version:record.questionnaire_version,questions,answer_count:questions.filter(q=>record.answers[q.id]?.trim()).length};await audit(c,reviewerActor,action,String(id));}
        else if(action==='admin-share'){
          exact(body,['id']);
          const active=await c.query(`SELECT id, token_hash FROM discovery.invite WHERE participant_id=$1 AND revoked_at IS NULL
            AND redeemed_at IS NULL AND expires_at>now() ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,[id]);
          const invite=active.rows[0];
          assert(invite,410);
          const linkOrigin=origin;
          const short=shortInvitationToken(invite.id,linkOrigin);
          const legacy=invitationToken(invite.id,linkOrigin);
          if(hash(short)===invite.token_hash)output={link:linkOrigin+'/i#token='+short};
          else {
            assert(hash(legacy)===invite.token_hash,409);
            output={link:linkOrigin+'/discovery/invite#token='+legacy};
          }
          await audit(c,reviewerActor,'share',String(id));
        }
        else if(action==='admin-note'){exact(body,['id','kind','content']);assert(['observation','interpretation','follow_up','confirmed_decision'].includes(String(body.kind)));const content=clean(body.content,6000);assert(content.trim());await c.query('INSERT INTO discovery.note VALUES ($1,$2,$3,$4,now())',[randomUUID(),id,body.kind,content]);await audit(c,reviewerActor,'note',String(id));output={ok:true};}
        else if(action==='admin-reviewed'){exact(body,['id']);await c.query('UPDATE discovery.participant SET reviewed_at=now() WHERE id=$1',[id]);await audit(c,reviewerActor,'reviewed',String(id));output={ok:true};}
        else if(action==='admin-revoke'){exact(body,['id']);await c.query('UPDATE discovery.invite SET revoked_at=now() WHERE participant_id=$1 AND revoked_at IS NULL',[id]);await audit(c,reviewerActor,'revoke',String(id));output={ok:true};}
        else if(action==='admin-delete'){exact(body,['id']);await c.query('DELETE FROM discovery.participant WHERE id=$1',[id]);await audit(c,reviewerActor,'delete',null);output={ok:true};}
        else throw new Failure(404);
      }
    }else {
      const s=await session(c,req,'participant');const id=s.participant_id;
      // Lock the invitation during mutations so revocation is serialized with saves.
      const row=(await c.query('SELECT * FROM discovery.participant WHERE id=$1 FOR UPDATE',[id])).rows[0];assert(row,404);
      const valid=await c.query('SELECT id FROM discovery.invite WHERE id=$1 AND revoked_at IS NULL AND expires_at>now() FOR UPDATE',[s.invite_id]);assert(valid.rowCount===1,403);
      if(action==='session')output={production:production(),questionnaire_version:row.questionnaire_version,questionnaire:row.questionnaire_version==='discovery-v2'?v2:v1,name:row.name,answer_language:row.answer_language,locale:row.locale,answers:row.answers,step:row.step,version:row.version,receipt:row.receipt};
      else if(action==='draft'){
        assert(!row.submitted_at,409);const values=draft(body,row.questionnaire_version);assert(row.version===body.version,409);
        const result=await c.query('UPDATE discovery.participant SET name=$1,answer_language=$2,locale=$3,answers=$4,step=$5,version=version+1,updated_at=now() WHERE id=$7 AND version=$6 RETURNING version',[...values,id]);assert(result.rowCount===1,409);output={version:result.rows[0].version};
      }else if(action==='submit'){
        exact(body,['consent','version']);assert(body.consent===true&&Number.isInteger(body.version));
        if(row.receipt)output={receipt:row.receipt};else{assert(row.version===body.version,409);const receipt=randomUUID();await c.query(`UPDATE discovery.participant SET submitted_at=now(),consent_at=now(),consent_version=$3,receipt=$1,updated_at=now() WHERE id=$2`,[receipt,id,production()?'discovery-production-v1':'preview-v1']);await audit(c,'participant','submit',id);output={receipt};}
      }else if(action==='logout'){exact(body,[]);await c.query('DELETE FROM discovery.session WHERE token_hash=$1',[hash(readCookie(req,participantCookie))]);res.setHeader('Set-Cookie',cookie(participantCookie,'',0));output={ok:true};}
      else throw new Failure(404);
    }
    stage='commit';
    await c.query('COMMIT');inTransaction=false;return res.status(200).json(output);
  }catch(error){logFailure(error instanceof Failure?error.status:503,error);if(inTransaction)await c?.query('ROLLBACK').catch(()=>{});res.removeHeader('Set-Cookie');return res.status(error instanceof Failure?error.status:503).json({error:'request_failed',requestId});}
  finally{c?.release();}
}
export default function handler(req:VercelRequest,res:VercelResponse){return handle(req,res);}
