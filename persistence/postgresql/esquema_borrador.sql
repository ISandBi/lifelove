-- Borrador de Fase 0. En la Fase 4 se convierte en migraciones de EF Core.
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL,
  display_name  text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 60),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_uq ON users (lower(email));

CREATE TABLE couples (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- slot 1 o 2 limita la pareja a dos personas sin triggers
CREATE TABLE couple_members (
  couple_id  uuid NOT NULL REFERENCES couples ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  slot       smallint NOT NULL CHECK (slot IN (1, 2)),
  PRIMARY KEY (couple_id, user_id),
  UNIQUE (couple_id, slot),
  UNIQUE (user_id)
);

CREATE TABLE invitations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id   uuid NOT NULL REFERENCES couples ON DELETE CASCADE,
  token_hash  bytea NOT NULL UNIQUE,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);

CREATE TABLE worlds (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id  uuid NOT NULL REFERENCES couples ON DELETE CASCADE,
  season     text NOT NULL DEFAULT 'winter'
             CHECK (season IN ('winter','spring','summer','autumn')),
  version    bigint NOT NULL DEFAULT 1,
  UNIQUE (id, couple_id)
);

-- La clave compuesta impide colgar datos de una pareja en el mundo de otra
CREATE TABLE world_objects (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  world_id    uuid NOT NULL,
  couple_id   uuid NOT NULL,
  asset_key   text NOT NULL,
  transform   jsonb NOT NULL,
  state       jsonb NOT NULL DEFAULT '{}',
  version     bigint NOT NULL DEFAULT 1,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (world_id, couple_id) REFERENCES worlds (id, couple_id) ON DELETE CASCADE
);
CREATE INDEX world_objects_world_ix ON world_objects (world_id);

CREATE TABLE sessions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  world_id         uuid NOT NULL,
  couple_id        uuid NOT NULL,
  state            text NOT NULL DEFAULT 'CREATED' CHECK (state IN
    ('CREATED','WAITING_FOR_PARTNER','ALLOCATING','STARTING','CONNECTING',
     'ACTIVE','RECONNECTING','SAVING','FAILED','TERMINATED')),
  version          bigint NOT NULL DEFAULT 1,
  idempotency_key  text NOT NULL,
  started_at       timestamptz,
  ended_at         timestamptz,
  FOREIGN KEY (world_id, couple_id) REFERENCES worlds (id, couple_id) ON DELETE CASCADE,
  UNIQUE (couple_id, idempotency_key)
);
CREATE UNIQUE INDEX one_live_session_per_world ON sessions (world_id)
  WHERE state <> 'TERMINATED';

CREATE TABLE session_events (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id  uuid NOT NULL REFERENCES sessions ON DELETE CASCADE,
  from_state  text,
  to_state    text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  detail      jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE photos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id   uuid NOT NULL REFERENCES couples ON DELETE CASCADE,
  uploader_id uuid REFERENCES users ON DELETE SET NULL,
  object_key  text NOT NULL UNIQUE,
  bytes       integer NOT NULL CHECK (bytes BETWEEN 1 AND 10485760),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE memories (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id    uuid NOT NULL REFERENCES couples ON DELETE CASCADE,
  title        text NOT NULL,
  note         text,
  happened_on  date NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE goals (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id  uuid NOT NULL REFERENCES couples ON DELETE CASCADE,
  title      text NOT NULL,
  progress   smallint NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100)
);

CREATE TABLE activity_log (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  couple_id  uuid NOT NULL REFERENCES couples ON DELETE CASCADE,
  kind       text NOT NULL,
  at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE seasonal_events (
  id        text PRIMARY KEY,
  season    text NOT NULL CHECK (season IN ('winter','spring','summer','autumn')),
  starts_on date NOT NULL,
  ends_on   date NOT NULL CHECK (ends_on >= starts_on)
);

-- Aislamiento por pareja: la API fija app.couple_id en cada transacción
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['worlds','world_objects','sessions','photos','memories','goals','activity_log']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY couple_isolation ON %I
      USING (couple_id = NULLIF(current_setting('app.couple_id', true), '')::uuid)
      WITH CHECK (couple_id = NULLIF(current_setting('app.couple_id', true), '')::uuid)$p$, t);
  END LOOP;
END $$;
