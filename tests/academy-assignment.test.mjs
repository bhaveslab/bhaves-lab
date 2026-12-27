import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyJournal,validateJournal,journalComplete,readJournal,saveJournal} from '../api/_lib/academy/assignment.mjs';

test('state-only journal accepts three private draft entries and rejects malformed data',()=>{
 const draft=emptyJournal();
 assert.equal(journalComplete(draft),false);
 assert.ok(validateJournal(draft));
 for(const e of draft.entries){e.when='Jan 18, 9 AM';e.state='I do not know yet';}
 assert.equal(journalComplete(draft),true);
 assert.equal(validateJournal({...draft,revision:-1}),null);
 assert.equal(validateJournal({...draft,entries:[draft.entries[0]]}),null);
 assert.equal(validateJournal({...draft,entries:[{...draft.entries[0],state:'x'.repeat(2001)},...draft.entries.slice(1)]}),null);
 assert.equal(validateJournal({...draft,entries:[{...draft.entries[0],meaning:'Not a state'},...draft.entries.slice(1)]}),null);
});
test('private journal saves, resumes, isolates student IDs and rejects stale edits',async()=>{
 const rows=new Map();
 const pool={query:async(sql,args)=>{
   const [id,c,body,revision]=args;const key=id+':'+c;const current=rows.get(key);
   if(sql.startsWith('SELECT'))return {rows:current?[current]:[]};
   if(sql.startsWith('INSERT')){
     assert.equal(revision,0);if(current)return {rows:[]};
   }else{
     assert.match(sql,/WHERE account_id=\$1 AND course=\$2 AND revision=\$4/);
     if(!current||current.revision!==revision)return {rows:[]};
   }
   const row={revision:revision+1,entries:JSON.parse(body)};rows.set(key,row);return {rows:[row]};
 }};
 const a={id:'student-a'},b={id:'student-b'};
 const draft=await readJournal(pool,a);draft.entries[0].state='Curiosity';
 const first=await saveJournal(pool,a,draft);assert.equal(first.status,200);assert.equal(first.journal.revision,1);
 assert.deepEqual(await readJournal(pool,a),first.journal);
 assert.deepEqual(await readJournal(pool,b),emptyJournal());
 assert.equal((await saveJournal(pool,a,draft)).status,409);
 const newer=structuredClone(first.journal);newer.entries[0].state='Ease';
 assert.equal((await saveJournal(pool,a,newer)).status,200);
 assert.equal((await saveJournal(pool,a,first.journal)).status,409);
 assert.equal((await readJournal(pool,a)).entries[0].state,'Ease');
 assert.equal((await saveJournal(pool,b,{...draft,revision:2})).status,409);
 assert.equal((await saveJournal(pool,b,{revision:0,entries:[]})).status,400);
});

test('real PostgreSQL-compatible migration and account-specific journal persistence', {skip:!process.env.PGLITE_TEST_MODULE},async()=>{
 const {PGlite}=await import(process.env.PGLITE_TEST_MODULE);
 const {readFile}=await import('node:fs/promises');
 const db=new PGlite();
 try{
   await db.exec(await readFile(new URL('../db/academy.sql',import.meta.url),'utf8'));
   const {rows:[a,b]}=await db.query("INSERT INTO academy.account(role) VALUES ('student'),('student') RETURNING id");
   const draft=await readJournal(db,a);draft.entries[0].state='Curiosity';
   const saved=await saveJournal(db,a,draft);assert.equal(saved.status,200);
   assert.deepEqual(await readJournal(db,a),saved.journal);
   assert.deepEqual(await readJournal(db,b),emptyJournal());
   assert.equal((await saveJournal(db,a,draft)).status,409);
   const next=structuredClone(saved.journal);next.entries[0].state='Ease';
   assert.equal((await saveJournal(db,a,next)).status,200);
   assert.equal((await readJournal(db,a)).entries[0].state,'Ease');
 }finally{await db.close();}
});
