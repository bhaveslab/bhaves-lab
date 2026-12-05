import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {course,startCheckout,entitled,readProgress,advance} from '../api/_lib/academy/course.mjs';
test('individual test purchase, refund, student isolation and idempotent progress',async()=>{
  const {PGlite}=await import(process.env.PGLITE_TEST_MODULE);
  const db=new PGlite();
  try{
    await db.exec(await readFile(new URL('../db/academy.sql',import.meta.url),'utf8'));
    const {rows:[student,other]}=await db.query("INSERT INTO academy.account(role) VALUES ('student'),('student') RETURNING id");
    let refunded=0;
    const stripe={checkout:{sessions:{
      async create(input){assert.equal(input.line_items[0].price_data.unit_amount,5000);return {livemode:false,id:'fixture',url:'https://example.test/checkout'};},
      async retrieve(){return {livemode:false,client_reference_id:student.id,metadata:{course,account:student.id},mode:'payment',payment_status:'paid',currency:'usd',amount_total:5000,payment_intent:{latest_charge:{paid:true,amount_refunded:refunded,disputed:false}}};}
    }}};
    await startCheckout(db,stripe,student,'https://example.test');
    assert.equal(await entitled(db,stripe,student),true);
    assert.equal(await entitled(db,stripe,other),false);
    await advance(db,student,0);await advance(db,student,0);
    assert.deepEqual(await readProgress(db,student),{step:1,completed:false});
    for(const step of [1,2])await advance(db,student,step);
    assert.deepEqual(await readProgress(db,student),{step:2,completed:true});
    assert.deepEqual(await readProgress(db,other),{step:0,completed:false});
    refunded=5000;assert.equal(await entitled(db,stripe,student),false);
  }finally{await db.close();}
});
