-- AllIn internal relationship reference (PostgreSQL). NOT a tested migration.
-- Generate/review Drizzle migration; no production use before testing.
CREATE TABLE occasion (
 id uuid PRIMARY KEY, title varchar(80) NOT NULL, area_label varchar(80) NOT NULL,
 target_size smallint NOT NULL CHECK (target_size BETWEEN 2 AND 12),
 original_label varchar(80), original_start timestamptz, planned_start timestamptz NOT NULL,
 approved_context boolean NOT NULL CHECK (approved_context),
 mode text NOT NULL CHECK (mode IN ('FIXTURE','STAGING','LIVE')),
 state text NOT NULL CHECK (state IN ('COLLECTING','READY_TO_PLAN','PLAN_PROPOSED','READY_SIM','SIMULATED','NEEDS_EVIDENCE','UNRESOLVED','STALE')),
 rev bigint NOT NULL DEFAULT 1 CHECK (rev BETWEEN 1 AND 9007199254740991),
 locked_roster boolean NOT NULL DEFAULT false,
 batch_id uuid, current_plan_id uuid, expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (expires_at > created_at AND expires_at <= created_at + interval '24 hours')
);
CREATE TABLE member (
 id uuid PRIMARY KEY, occasion_id uuid NOT NULL REFERENCES occasion(id) ON DELETE CASCADE,
 role text NOT NULL CHECK (role IN ('HOST','MEMBER')), status text NOT NULL CHECK (status IN ('ACTIVE','WITHDRAWN')),
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (occasion_id,id)
);
CREATE UNIQUE INDEX member_one_active_host ON member(occasion_id) WHERE role='HOST' AND status='ACTIVE';
CREATE INDEX member_scope ON member(occasion_id,status);
CREATE TABLE invite (
 id uuid PRIMARY KEY, occasion_id uuid NOT NULL REFERENCES occasion(id) ON DELETE CASCADE,
 token_hash bytea UNIQUE NOT NULL CHECK(octet_length(token_hash)=32), created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL, redeemed_at timestamptz, revoked_at timestamptz,
 CHECK (expires_at > created_at)
);
CREATE TABLE session (
 id uuid PRIMARY KEY, occasion_id uuid NOT NULL, member_id uuid NOT NULL,
 token_hash bytea UNIQUE NOT NULL CHECK(octet_length(token_hash)=32),
 expires_at timestamptz NOT NULL, last_seen timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz,
 FOREIGN KEY(occasion_id,member_id) REFERENCES member(occasion_id,id) ON DELETE CASCADE
);
CREATE TABLE private_input (
 member_id uuid PRIMARY KEY, occasion_id uuid NOT NULL,
 encrypted_payload bytea NOT NULL, iv bytea NOT NULL CHECK(octet_length(iv)=12),
 auth_tag bytea NOT NULL CHECK(octet_length(auth_tag)=16), key_id text NOT NULL,
 input_version integer NOT NULL CHECK(input_version>0), confirmed_at timestamptz NOT NULL,
 FOREIGN KEY(occasion_id,member_id) REFERENCES member(occasion_id,id) ON DELETE CASCADE
);
CREATE TABLE fact_batch (
 id uuid PRIMARY KEY, occasion_id uuid NOT NULL REFERENCES occasion(id) ON DELETE CASCADE,
 rev_created bigint NOT NULL CHECK(rev_created>0), mode text NOT NULL CHECK(mode='FIXTURE'),
 source_set jsonb NOT NULL CHECK(jsonb_typeof(source_set)='array'), created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL, batch_hash bytea NOT NULL CHECK(octet_length(batch_hash)=32),
 UNIQUE(occasion_id,id), CHECK(expires_at>created_at)
);
CREATE TABLE fact (
 id uuid PRIMARY KEY, batch_id uuid NOT NULL REFERENCES fact_batch(id) ON DELETE CASCADE,
 category text NOT NULL CHECK(category IN ('MENU','CHARGE','ROUTE','SLOT','CAPACITY','DIET')),
 evidence_ref varchar(160) NOT NULL, payload_json jsonb NOT NULL CHECK(jsonb_typeof(payload_json)='object'),
 provenance text NOT NULL CHECK(provenance IN ('FIXTURE','MANUAL')),
 observed_at timestamptz NOT NULL, expires_at timestamptz NOT NULL, contested boolean NOT NULL DEFAULT false,
 CHECK(expires_at>observed_at)
);
CREATE TABLE solve_run (
 id uuid PRIMARY KEY, occasion_id uuid NOT NULL, batch_id uuid NOT NULL,
 snapshot_rev bigint NOT NULL CHECK(snapshot_rev>0),
 fingerprint bytea NOT NULL CHECK(octet_length(fingerprint)=32),
 status text NOT NULL CHECK(status IN ('PENDING','SETTLED','FAILED')),
 summary_json jsonb, created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL, UNIQUE(occasion_id,fingerprint),
 FOREIGN KEY(occasion_id,batch_id) REFERENCES fact_batch(occasion_id,id) ON DELETE CASCADE,
 CHECK(summary_json IS NULL OR jsonb_typeof(summary_json)='object')
);
CREATE TABLE plan (
 id uuid PRIMARY KEY, occasion_id uuid NOT NULL, rev bigint NOT NULL CHECK(rev>0), batch_id uuid NOT NULL,
 shared_plan_json jsonb NOT NULL CHECK(jsonb_typeof(shared_plan_json)='object'),
 internal_hmac bytea NOT NULL CHECK(octet_length(internal_hmac)=32), valid_until timestamptz NOT NULL,
 state text NOT NULL CHECK(state IN ('ACTIVE','SUPERSEDED')), created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(occasion_id,id), UNIQUE(occasion_id,rev),
 FOREIGN KEY(occasion_id,batch_id) REFERENCES fact_batch(occasion_id,id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX plan_one_active ON plan(occasion_id) WHERE state='ACTIVE';
CREATE TABLE assignment (
 occasion_id uuid NOT NULL, plan_id uuid NOT NULL, member_id uuid NOT NULL,
 encrypted_payload bytea NOT NULL, iv bytea NOT NULL CHECK(octet_length(iv)=12),
 auth_tag bytea NOT NULL CHECK(octet_length(auth_tag)=16), key_id text NOT NULL,
 PRIMARY KEY(plan_id,member_id), FOREIGN KEY(occasion_id,plan_id) REFERENCES plan(occasion_id,id) ON DELETE CASCADE,
 FOREIGN KEY(occasion_id,member_id) REFERENCES member(occasion_id,id) ON DELETE CASCADE
);
CREATE TABLE approval (
 occasion_id uuid NOT NULL, plan_id uuid NOT NULL, member_id uuid NOT NULL,
 rev bigint NOT NULL CHECK(rev>0), decision text NOT NULL CHECK(decision IN ('ACCEPT','DECLINE')),
 decided_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(plan_id,member_id),
 FOREIGN KEY(occasion_id,plan_id) REFERENCES plan(occasion_id,id) ON DELETE CASCADE,
 FOREIGN KEY(occasion_id,member_id) REFERENCES member(occasion_id,id) ON DELETE CASCADE
);
CREATE TABLE sim_receipt (
 id uuid PRIMARY KEY, occasion_id uuid NOT NULL, plan_id uuid UNIQUE NOT NULL, rev bigint NOT NULL CHECK(rev>0),
 reference varchar(64) UNIQUE NOT NULL CHECK(reference LIKE 'SIM-%'),
 created_at timestamptz NOT NULL DEFAULT now(), public_summary_json jsonb NOT NULL CHECK(jsonb_typeof(public_summary_json)='object'),
 superseded_at timestamptz, UNIQUE(occasion_id,id),
 FOREIGN KEY(occasion_id,plan_id) REFERENCES plan(occasion_id,id) ON DELETE CASCADE
);
CREATE TABLE idempotency (
 occasion_id uuid NOT NULL, actor_member_id uuid NOT NULL, key_hash bytea NOT NULL CHECK(octet_length(key_hash)=32),
 action text NOT NULL CHECK(action='SIM_RECEIPT'), request_digest bytea NOT NULL CHECK(octet_length(request_digest)=32),
 resulting_receipt_id uuid, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
 PRIMARY KEY(actor_member_id,action,key_hash),
 FOREIGN KEY(occasion_id,actor_member_id) REFERENCES member(occasion_id,id) ON DELETE CASCADE,
 FOREIGN KEY(occasion_id,resulting_receipt_id) REFERENCES sim_receipt(occasion_id,id) ON DELETE CASCADE
);
ALTER TABLE occasion ADD CONSTRAINT occasion_batch_scope FOREIGN KEY(id,batch_id)
 REFERENCES fact_batch(occasion_id,id) DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE occasion ADD CONSTRAINT occasion_plan_scope FOREIGN KEY(id,current_plan_id)
 REFERENCES plan(occasion_id,id) DEFERRABLE INITIALLY DEFERRED;
CREATE INDEX occasion_expiry_idx ON occasion(expires_at);
CREATE INDEX invite_expiry_idx ON invite(expires_at);
CREATE INDEX session_expiry_idx ON session(expires_at);
CREATE INDEX fact_batch_idx ON fact(batch_id);
CREATE INDEX assignment_member_idx ON assignment(member_id);
CREATE INDEX approval_member_idx ON approval(member_id);
CREATE INDEX solve_scope_idx ON solve_run(occasion_id,created_at);
-- Service enforces actor scope, adult consent, roster cap, exact snapshot/revision,
-- mode checks, TTL, ciphertext AAD, immutable facts/plan hash, no receipt before consent.
-- Clear pointers under lock before removing child records; root purge in one transaction.
