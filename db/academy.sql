-- Apply only to the Academy preview database as its migration owner.
BEGIN;
CREATE SCHEMA IF NOT EXISTS academy;
REVOKE ALL ON SCHEMA academy FROM PUBLIC;
CREATE TABLE IF NOT EXISTS academy.account (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('student', 'operator')),
  disabled boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS academy.invitation (
  digest text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES academy.account,
  expires_at timestamptz NOT NULL,
  redeemed_at timestamptz
);
CREATE TABLE IF NOT EXISTS academy.session (
  digest text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES academy.account,
  expires_at timestamptz NOT NULL
);
COMMIT;

BEGIN;
CREATE TABLE IF NOT EXISTS academy.purchase (
 account_id uuid NOT NULL REFERENCES academy.account,
 course text NOT NULL CHECK (course='unlimited-possibilities'),
 checkout text PRIMARY KEY,
 paid boolean NOT NULL DEFAULT false,
 checked_at timestamptz
);
CREATE TABLE IF NOT EXISTS academy.progress (
 account_id uuid NOT NULL REFERENCES academy.account,
 course text NOT NULL CHECK (course='unlimited-possibilities'),
 step smallint NOT NULL CHECK (step BETWEEN 0 AND 2),
 completed boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(account_id,course)
);
COMMIT;
CREATE OR REPLACE VIEW academy.operational_summary AS SELECT
 (SELECT count(*) FROM academy.account WHERE role='student' AND NOT disabled) AS students,
 (SELECT count(DISTINCT account_id) FROM academy.purchase WHERE paid) AS last_verified_enrollments,
 (SELECT max(checked_at) FROM academy.purchase) AS last_payment_check,
 (SELECT count(*) FROM academy.progress WHERE completed) AS completed,
 (SELECT max(updated_at) FROM academy.progress) AS last_progress;
