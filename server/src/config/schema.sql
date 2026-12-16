CREATE TABLE IF NOT EXISTS flowstate_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'user')),
  is_verified boolean NOT NULL DEFAULT false,
  otp_code text,
  otp_expires timestamptz,
  reset_token text,
  reset_token_expires timestamptz,
  created_date timestamptz NOT NULL DEFAULT now(),
  updated_date timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE flowstate_users ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '';
ALTER TABLE flowstate_users ADD COLUMN IF NOT EXISTS auth_version integer NOT NULL DEFAULT 0;
ALTER TABLE flowstate_users ADD COLUMN IF NOT EXISTS otp_attempts integer NOT NULL DEFAULT 0;
ALTER TABLE flowstate_users ADD COLUMN IF NOT EXISTS otp_sent_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS flowstate_users_reset_token_idx
  ON flowstate_users (reset_token) WHERE reset_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS flowstate_entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES flowstate_users (id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  created_date timestamptz NOT NULL DEFAULT now(),
  updated_date timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS flowstate_entities_owner_type_created_idx
  ON flowstate_entities (owner_user_id, entity_type, created_date DESC, id DESC);

CREATE TABLE IF NOT EXISTS flowstate_customer_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES flowstate_entities (id) ON DELETE CASCADE,
  email text NOT NULL,
  version integer NOT NULL DEFAULT 0,
  code_digest text,
  code_expires timestamptz,
  code_sent_at timestamptz,
  code_attempts integer NOT NULL DEFAULT 0
);
