-- REVIEW ONLY. Do not apply to any connected database without owner approval.
-- Use a dedicated least-privilege application role restricted to this schema.
BEGIN;
CREATE SCHEMA discovery;
REVOKE ALL ON SCHEMA discovery FROM PUBLIC;
CREATE TABLE discovery.participant (
  id uuid PRIMARY KEY, name text NOT NULL DEFAULT '', answer_language text NOT NULL DEFAULT '',
  locale text NOT NULL DEFAULT 'en', answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  step integer NOT NULL DEFAULT -1, version integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  questionnaire_version text NOT NULL DEFAULT 'discovery-v1', submitted_at timestamptz,
  consent_version text, consent_at timestamptz, receipt uuid UNIQUE, reviewed_at timestamptz,
  CHECK (locale IN ('en','es','fr','ar','zh')), CHECK (step BETWEEN -1 AND 5),
  CHECK (jsonb_typeof(answers)='object'), CHECK (version>=0),
  CHECK ((submitted_at IS NULL AND consent_at IS NULL AND consent_version IS NULL AND receipt IS NULL)
    OR (submitted_at IS NOT NULL AND consent_at IS NOT NULL AND consent_version IS NOT NULL AND receipt IS NOT NULL))
);
CREATE TABLE discovery.invite (
  id uuid PRIMARY KEY, participant_id uuid NOT NULL REFERENCES discovery.participant(id) ON DELETE CASCADE,
  token_hash text UNIQUE NOT NULL, expires_at timestamptz NOT NULL, redeemed_at timestamptz, revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE discovery.session (
  token_hash text PRIMARY KEY, role text NOT NULL CHECK (role IN ('participant','admin')),
  invite_id uuid REFERENCES discovery.invite(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL,
  CHECK ((role='participant' AND invite_id IS NOT NULL) OR (role='admin' AND invite_id IS NULL))
);
CREATE TABLE discovery.note (
  id uuid PRIMARY KEY, participant_id uuid NOT NULL REFERENCES discovery.participant(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('observation','interpretation','follow_up','confirmed_decision')),
  content text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE discovery.audit (
  id uuid PRIMARY KEY, actor text NOT NULL, action text NOT NULL, record_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE discovery.rate_limit (
  bucket text PRIMARY KEY, window_start timestamptz NOT NULL, attempts integer NOT NULL
);
CREATE INDEX ON discovery.invite(participant_id);
CREATE INDEX ON discovery.session(expires_at);
CREATE INDEX ON discovery.note(participant_id,created_at);
COMMIT;
