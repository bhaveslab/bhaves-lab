import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, createHash } from 'node:crypto';
import { checkConfig, createPilotCheckout, verifyWebhook, acceptPaidWebhook, hasPilotAccess, validPaidOrder, makeShopifyGateway } from './shopify-pilot.mjs';

const cfg = { runtime:'preview', enabled:true, testShop:'academy-test.myshopify.com',
  productionShop:'live-store.myshopify.com', variantId:'gid://shopify/ProductVariant/123',
  currency:'USD', priceMinor:5000 };
const account = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const orderId = 'gid://shopify/Order/456';
const secret = 'fixture-secret-not-a-real-credential';
const digest = s => createHash('sha256').update(s).digest('hex');
const money = amount => ({ shopMoney:{ amount, currencyCode:'USD' } });
function fixture() {
  const rows = new Map(), orders = new Map();
  const store = {
    async insert(b) { rows.set(b.hash,{...b}); },
    async find(h) { return rows.get(h) ?? null; },
    async bind(h,id) {
      const r=rows.get(h);
      if (!r || new Date(r.expiresAt).getTime() <= Date.now() || (r.orderId && r.orderId !== id) ||
          [...rows.values()].some(x => x.hash !== h && x.orderId === id)) return false;
      r.orderId=id; return true;
    },
    async forAccount(a,c) { return [...rows.values()].filter(r=>r.accountId===a && r.course===c && r.orderId); }
  };
  let claim;
  const gateway = {
    async createCart(input) { claim=input.claim; return 'https://' + cfg.testShop + '/cart/c/test'; },
    async readOrder(id) { return orders.get(id) ?? null; }
  };
  return {store,gateway,rows,orders, get claim(){return claim;}};
}
function order(claim) {
  return { id:orderId, test:true, cancelledAt:null, displayFinancialStatus:'PAID',
    totalOutstandingSet:money('0.00'), totalRefundedSet:money('0.00'),
    totalDiscountsSet:money('0.00'), subtotalPriceSet:money('50.00'),
    customAttributes:[{key:'academy_claim',value:claim}],
    lineItems:{nodes:[{quantity:1,variant:{id:cfg.variantId}}],pageInfo:{hasNextPage:false}} };
}
function signed(id=orderId) {
  const raw=Buffer.from(JSON.stringify({admin_graphql_api_id:id}));
  return {raw,signature:createHmac('sha256',secret).update(raw).digest('base64')};
}
test('preview requires a separate explicitly enabled test shop', () => {
  assert.doesNotThrow(()=>checkConfig(cfg));
  for(const change of [{runtime:'production'},{enabled:false},{testShop:cfg.productionShop},{testShop:'attacker.example'},{priceMinor:0},{variantId:'123'}])
    assert.throws(()=>checkConfig({...cfg,...change}));
});
test('checkout binds a random claim to the authenticated student, never to an email', async () => {
  const f=fixture();
  const url=await createPilotCheckout({accountId:account,cfg,store:f.store,gateway:f.gateway});
  assert.equal(new URL(url).hostname,cfg.testShop);
  assert.equal(f.claim.length,43);
  assert.equal(f.rows.get(digest(f.claim)).accountId,account);
  assert.equal([...f.rows.keys()][0].includes(f.claim),false);
  await assert.rejects(createPilotCheckout({accountId:'not-an-account',cfg,store:f.store,gateway:f.gateway}));
});
test('unexpected checkout host is rejected', async () => {
  const f=fixture();
  await assert.rejects(createPilotCheckout({accountId:account,cfg,store:f.store,gateway:{async createCart(){return 'https://evil.example/';}}}));
});
test('signed paid event unlocks only the bound student; duplicate delivery is safe', async () => {
  const f=fixture();
  await createPilotCheckout({accountId:account,cfg,store:f.store,gateway:f.gateway});
  f.orders.set(orderId,order(f.claim));
  const event={...signed(),shop:cfg.testShop,topic:'orders/paid',cfg,store:f.store,gateway:f.gateway,secret};
  assert.equal(await acceptPaidWebhook(event),true);
  assert.equal(await acceptPaidWebhook(event),true);
  assert.equal(await hasPilotAccess({accountId:account,cfg,store:f.store,gateway:f.gateway}),true);
  assert.equal(await hasPilotAccess({accountId:other,cfg,store:f.store,gateway:f.gateway}),false);
  f.orders.get(orderId).totalRefundedSet=money('1.00');
  assert.equal(await hasPilotAccess({accountId:account,cfg,store:f.store,gateway:f.gateway}),false);
});
test('rejects tampering, wrong shop, topic, expired claim and missing order', async () => {
  const f=fixture();
  await createPilotCheckout({accountId:account,cfg,store:f.store,gateway:f.gateway});
  f.orders.set(orderId,order(f.claim));
  const event={...signed(),shop:cfg.testShop,topic:'orders/paid',cfg,store:f.store,gateway:f.gateway,secret};
  assert.equal(verifyWebhook(Buffer.from('modified'),event.signature,secret),false);
  assert.equal(await acceptPaidWebhook({...event,signature:'bad'}),false);
  assert.equal(await acceptPaidWebhook({...event,shop:cfg.productionShop}),false);
  assert.equal(await acceptPaidWebhook({...event,topic:'orders/updated'}),false);
  assert.equal(await acceptPaidWebhook({...event,...signed('gid://shopify/Order/999')}),false);
  f.rows.get(digest(f.claim)).expiresAt=new Date(0);
  assert.equal(await acceptPaidWebhook(event),false);
});
test('strictly validates the test order, product, payment and price', () => {
  const claim='A'.repeat(43);
  assert.equal(validPaidOrder(order(claim),cfg),true);
  for(const mutate of [
    o=>o.test=false, o=>o.cancelledAt='2026-12-30T00:00:00Z',
    o=>o.displayFinancialStatus='PENDING',o=>o.totalOutstandingSet=money('1.00'),
    o=>o.totalRefundedSet=money('0.01'),o=>o.totalDiscountsSet=money('1.00'),
    o=>o.subtotalPriceSet=money('49.99'),o=>o.lineItems.nodes[0].quantity=2,
    o=>o.lineItems.nodes[0].variant.id='gid://shopify/ProductVariant/999',
    o=>o.lineItems.pageInfo.hasNextPage=true,
    o=>o.customAttributes.push({key:'academy_claim',value:claim}),
    o=>o.subtotalPriceSet.shopMoney.currencyCode='EUR'
  ]) { const o=order(claim); mutate(o); assert.equal(validPaidOrder(o,cfg),false); }
});
test('gateway sends only server-side test-shop requests and fails on GraphQL errors', async () => {
  const calls=[];
  const fakeFetch=async (url,init)=>{
    calls.push({url,init,body:JSON.parse(init.body)});
    return {ok:true,async json(){return calls.length===1 ?
      {data:{cartCreate:{cart:{checkoutUrl:'https://'+cfg.testShop+'/cart/c/test'},userErrors:[]}}} :
      {data:{order:order('A'.repeat(43))}};}};
  };
  const gateway=makeShopifyGateway({...cfg,storefrontToken:'fixture-store',adminToken:'fixture-admin'},fakeFetch);
  await gateway.createCart({variantId:cfg.variantId,attributeKey:'academy_claim',claim:'A'.repeat(43)});
  await gateway.readOrder(orderId);
  assert.equal(calls.length,2);
  assert.equal(new URL(calls[0].url).hostname,cfg.testShop);
  assert.equal(calls[0].body.variables.input.lines[0].merchandiseId,cfg.variantId);
  assert.equal(calls[1].body.variables.id,orderId);
  const failing=makeShopifyGateway({...cfg,storefrontToken:'x',adminToken:'y'},async()=>({ok:true,async json(){return {errors:[{}]};}}));
  await assert.rejects(failing.readOrder(orderId));
});
