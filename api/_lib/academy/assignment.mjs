import { course } from './course.mjs';

const fields = ['when','state','other','dominant','unclear'];
const blank = () => ({when:'',state:'',other:'',dominant:'',unclear:''});
export const emptyJournal = () => ({revision:0,entries:[blank(),blank(),blank()]});
export function validateJournal(input) {
  if (!input || !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      input.revision > 2147483646 || !Array.isArray(input.entries) || input.entries.length !== 3) return null;
  const entries=[];
  for(const entry of input.entries) {
    if(!entry || typeof entry !== 'object' || Array.isArray(entry) ||
       Object.keys(entry).some(key=>!fields.includes(key))) return null;
    const clean={};
    for(const key of fields) {
      if(typeof entry[key] !== 'string' || entry[key].length > (key==='when'?40:2000) ||
         entry[key].includes('\0')) return null;
      clean[key]=entry[key];
    }
    entries.push(clean);
  }
  return {revision:input.revision,entries};
}
export function journalComplete(journal) {
  const valid=validateJournal(journal);
  return Boolean(valid && valid.entries.every(e=>e.when.trim()&&e.state.trim()));
}
export async function readJournal(pool,user) {
  const {rows}=await pool.query(
    'SELECT revision, entries FROM academy.state_assignment WHERE account_id=$1 AND course=$2',
    [user.id,course]);
  return rows[0]??emptyJournal();
}
export async function saveJournal(pool,user,body) {
  const data=validateJournal(body);
  if(!data)return {status:400};
  // Account identity comes only from the authenticated session. Optimistic locking
  // rejects stale concurrent edits; a new row may only be created at revision zero.
  const args=[user.id,course,JSON.stringify(data.entries),data.revision];
  const sql=data.revision===0
    ? `INSERT INTO academy.state_assignment(account_id,course,entries,revision)
       VALUES ($1,$2,$3::jsonb,$4+1) ON CONFLICT (account_id,course) DO NOTHING RETURNING revision,entries`
    : `UPDATE academy.state_assignment SET entries=$3::jsonb,revision=revision+1,updated_at=now()
       WHERE account_id=$1 AND course=$2 AND revision=$4 RETURNING revision,entries`;
  const {rows}=await pool.query(sql,args);
  return rows[0]?{status:200,journal:rows[0]}:{status:409};
}
