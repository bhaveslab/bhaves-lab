import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const COURSE = 'unlimited-possibilities';
const ATTRIBUTE = 'academy_claim';
const shopPattern = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;
const orderPattern = /^gid:\/\/shopify\/Order\/[0-9]+$/;
const variantPattern = /^gid:\/\/shopify\/ProductVariant\/[0-9]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hash = value => createHash('sha256').update(value).digest('hex');

export function checkConfig(c) {
  if (c.runtime !== 'preview' || c.enabled !== true ||
      !shopPattern.test(c.testShop ?? '') || !shopPattern.test(c.productionShop ?? '') ||
      c.testShop === c.productionShop || !variantPattern.test(c.variantId ?? '') ||
      c.currency !== 'USD' || !Number.isSafeInteger(c.priceMinor) || c.priceMinor < 1) {
    throw Error('Shopify pilot requires an explicitly enabled, separate preview test shop.');
  }
}
function minorUsd(money) {
  const m = money?.shopMoney;
  if (m?.currencyCode !== 'USD' || typeof m.amount !== 'string' || !/^\d+(\.\d{1,2})?$/.test(m.amount)) return null;
  const [whole, fraction = ''] = m.amount.split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}
function claimFrom(order) {
  const values = (order?.customAttributes ?? []).filter(a => a.key === ATTRIBUTE);
  const value = values.length === 1 ? values[0].value : '';
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}
export function validPaidOrder(order, cfg) {
  checkConfig(cfg);
  const lines = order?.lineItems;
  return !!(orderPattern.test(order?.id ?? '') && order.test === true &&
    order.cancelledAt === null && order.displayFinancialStatus === 'PAID' &&
    minorUsd(order.totalOutstandingSet) === 0 &&
    minorUsd(order.totalRefundedSet) === 0 &&
    minorUsd(order.totalDiscountsSet) === 0 &&
    minorUsd(order.subtotalPriceSet) === cfg.priceMinor &&
    lines?.pageInfo?.hasNextPage === false && lines.nodes?.length === 1 &&
    lines.nodes[0].quantity === 1 && lines.nodes[0].variant?.id === cfg.variantId &&
    claimFrom(order));
}

// The caller must derive accountId from an authenticated student session, not request JSON.
export async function createPilotCheckout({ accountId, cfg, store, gateway, now = Date.now() }) {
  checkConfig(cfg);
  if (!uuidPattern.test(accountId ?? '')) throw Error('Authenticated student required.');
  const claim = randomBytes(32).toString('base64url');
  await store.insert({ hash: hash(claim), accountId, course: COURSE, expiresAt: new Date(now + 2 * 3600_000) });
  const url = await gateway.createCart({ variantId: cfg.variantId, attributeKey: ATTRIBUTE, claim });
  const checkout = new URL(url);
  if (checkout.protocol !== 'https:' || checkout.hostname !== cfg.testShop || checkout.username || checkout.password) {
    throw Error('Unexpected checkout destination.');
  }
  return checkout.href;
}

// Verify the untouched request bytes, before parsing JSON. Never log the claim or body.
export function verifyWebhook(raw, signature, secret) {
  if (!Buffer.isBuffer(raw) || typeof secret !== 'string' || !secret ||
      typeof signature !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(signature)) return false;
  const actual = Buffer.from(signature, 'base64');
  const expected = createHmac('sha256', secret).update(raw).digest();
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function acceptPaidWebhook({ raw, signature, shop, topic, cfg, store, gateway, secret, now = Date.now() }) {
  checkConfig(cfg);
  if (shop !== cfg.testShop || topic !== 'orders/paid' || !verifyWebhook(raw, signature, secret)) return false;
  let body;
  try { body = JSON.parse(raw.toString('utf8')); } catch { return false; }
  const id = body?.admin_graphql_api_id;
  if (!orderPattern.test(id ?? '')) return false;
  // The signed event is only a signal. Read the current order from the configured shop.
  const order = await gateway.readOrder(id);
  if (order?.id !== id || !validPaidOrder(order, cfg)) return false;
  const claimHash = hash(claimFrom(order));
  const binding = await store.find(claimHash);
  if (!binding || binding.course !== COURSE || new Date(binding.expiresAt).getTime() < now) return false;
  // Atomic binding must be unique on order ID and must never change an existing binding.
  return await store.bind(claimHash, id);
}

export async function hasPilotAccess({ accountId, cfg, store, gateway }) {
  checkConfig(cfg);
  if (!uuidPattern.test(accountId ?? '')) return false;
  for (const binding of await store.forAccount(accountId, COURSE)) {
    if (!orderPattern.test(binding.orderId ?? '')) continue;
    const order = await gateway.readOrder(binding.orderId);
    if (order?.id === binding.orderId && validPaidOrder(order, cfg) &&
        hash(claimFrom(order)) === binding.hash) return true;
  }
  return false;
}

// Server-side, read-only Admin API + Storefront cart creation. Tokens never go to the browser.
export function makeShopifyGateway(cfg, fetchImpl = fetch) {
  checkConfig(cfg);
  if (!cfg.storefrontToken || !cfg.adminToken) throw Error('Test-shop credentials are required.');
  const version = '2026-10';
  async function graphql(path, headers, query, variables) {
    const response = await fetchImpl('https://' + cfg.testShop + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ query, variables }), redirect: 'error'
    });
    if (!response.ok) throw Error('Shopify request failed.');
    const result = await response.json();
    if (result.errors?.length || !result.data) throw Error('Shopify GraphQL failed.');
    return result.data;
  }
  return {
    async createCart({ variantId, attributeKey, claim }) {
      const data = await graphql('/api/' + version + '/graphql.json',
        { 'Shopify-Storefront-Private-Token': cfg.storefrontToken },
        'mutation PilotCart($input: CartInput!) { cartCreate(input: $input) { cart { checkoutUrl } userErrors { message } } }',
        { input: { lines: [{ merchandiseId: variantId, quantity: 1 }], attributes: [{ key: attributeKey, value: claim }] } });
      if (data.cartCreate?.userErrors?.length || !data.cartCreate?.cart?.checkoutUrl) throw Error('Test cart was not created.');
      return data.cartCreate.cart.checkoutUrl;
    },
    async readOrder(id) {
      if (!orderPattern.test(id)) return null;
      const query = 'query PilotOrder($id: ID!) { order(id: $id) { id test cancelledAt displayFinancialStatus customAttributes { key value } totalOutstandingSet { shopMoney { amount currencyCode } } totalRefundedSet { shopMoney { amount currencyCode } } totalDiscountsSet { shopMoney { amount currencyCode } } subtotalPriceSet { shopMoney { amount currencyCode } } lineItems(first: 2) { nodes { quantity variant { id } } pageInfo { hasNextPage } } } }';
      return (await graphql('/admin/api/' + version + '/graphql.json',
        { 'X-Shopify-Access-Token': cfg.adminToken }, query, { id })).order;
    }
  };
}

export function postgresStore(pool) {
  return {
    async insert(b) {
      await pool.query('INSERT INTO academy.shopify_pilot_claim(claim_hash,account_id,course,expires_at) VALUES ($1,$2,$3,$4)', [b.hash,b.accountId,b.course,b.expiresAt]);
    },
    async find(h) {
      const { rows } = await pool.query('SELECT course,expires_at AS "expiresAt" FROM academy.shopify_pilot_claim WHERE claim_hash=$1', [h]);
      return rows[0] ?? null;
    },
    async bind(h, id) {
      const r = await pool.query('UPDATE academy.shopify_pilot_claim SET order_gid=$2 WHERE claim_hash=$1 AND expires_at > now() AND (order_gid IS NULL OR order_gid=$2) RETURNING claim_hash', [h,id]);
      return r.rowCount === 1;
    },
    async forAccount(accountId, course) {
      const { rows } = await pool.query('SELECT claim_hash AS hash,order_gid AS "orderId" FROM academy.shopify_pilot_claim WHERE account_id=$1 AND course=$2 AND order_gid IS NOT NULL', [accountId,course]);
      return rows;
    }
  };
}
