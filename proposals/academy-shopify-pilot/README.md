# Academy Shopify payment pilot — isolated proposal

This is a **preview-only prototype**, not a deployed integration. The existing Academy uses a Stripe test checkout. These files do not alter that path, publish a product, enable live enrollment, or charge anyone. The tests use synthetic orders and a fake Shopify transport; no live checkout has been verified.

## What was tested locally
Run `node --test shopify-pilot.test.mjs` from this folder (Node 18+). The fixture covers checkout claim creation, signed paid-order processing, duplicate delivery, cross-account isolation, refund/cancellation and price/product checks, and failure on unexpected shop or GraphQL errors.

## Integration handoff
1. Review the existing Academy preview authentication and use its authenticated student ID, never a browser-supplied account ID. Keep the current Stripe test path unchanged unless explicitly enabling the separate pilot.
2. Confirm an **existing, separately authorized Shopify test/development store**, its test payment mode, the course-only variant and the approved test price. Do not change payment mode on the live shop, reuse an ebook variant, or create a new store without approval. The $50 in tests is a fixture, not launch pricing.
3. In the isolated preview database only, review and apply `preview-claim.sql` with least-privilege grants to the preview runtime role. Expired unbound claims need a retention/cleanup policy. No migration is applied by this package.
4. Configure the separate test-shop domain and its server-only Storefront private token, Admin read-orders token, app webhook secret, course variant GID, USD test price, and a preview-only enable flag. Never put credentials in client code or source control. Verify the test shop is not the production store.
5. Wire the checkout endpoint to the existing Academy session and same-origin CSRF controls, rate limiting and `createPilotCheckout`. Build `makeShopifyGateway` and `postgresStore` server-side. Return only the checkout URL to the authenticated student. Do not expose claim rows.
6. Configure a preview-only `orders/paid` webhook to pass the **raw body bytes**, HMAC header, shop domain and topic to `acceptPaidWebhook`. Verify signature before parsing. Keep the secret and raw body out of logs. Use a durable, retry-safe handler and return a non-2xx for transient failures. A rejected or unrelated order must never grant access. Do not expose the webhook or activate it in production.
7. Gate every private lesson, media and progress endpoint using the authenticated student ID and `hasPilotAccess`. It re-reads the order on each access so refunds/cancellation fail closed. Preserve existing role checks, CSRF, student progress, and operator reporting. Decide access duration, tax/discount policy, disputes and reporting before a production design is approved.
8. Verify a real **test-mode** checkout in the isolated environment, webhook delivery and retry, a different student's denial, resume, refund/cancellation, and mobile checkout. Reconcile missing webhooks manually in the pilot; decide on production reconciliation, disputes, privacy, tax and monitoring before any launch. Do not turn on public enrollment or live payments without owner approval.

The strict pilot accepts exactly one course variant, no discounts, USD, and a paid, unrefunded test order. It compares the subtotal before shipping and taxes. Other currencies, mixed carts and discounts are intentionally rejected. A checkout host other than the configured test-shop hostname is rejected; validate actual Shopify test checkout behavior before widening any allowlist.

## Reference
- https://shopify.dev/docs/api/storefront/latest/mutations/cartCreate
- https://shopify.dev/docs/api/admin-graphql/latest/objects/Order
- https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
