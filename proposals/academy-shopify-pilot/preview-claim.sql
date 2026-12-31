-- PROPOSAL ONLY. Apply to an isolated Academy preview database after review.
-- No production migration or privileges are changed by this package.
BEGIN;
CREATE TABLE IF NOT EXISTS academy.shopify_pilot_claim (
  claim_hash text PRIMARY KEY CHECK (length(claim_hash) = 64),
  account_id uuid NOT NULL REFERENCES academy.account(id),
  course text NOT NULL CHECK (course = 'unlimited-possibilities'),
  expires_at timestamptz NOT NULL,
  order_gid text UNIQUE
);
REVOKE ALL ON academy.shopify_pilot_claim FROM PUBLIC;
COMMIT;
