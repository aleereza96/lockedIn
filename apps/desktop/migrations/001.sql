CREATE TABLE "profile" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "firstName" varchar NOT NULL,
  "lastName" varchar NOT NULL,
  "email" varchar,
  "avatar" varchar NOT NULL);
CREATE TABLE "permission" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "slug" varchar NOT NULL,
  "description" varchar NOT NULL,
  "active" boolean NOT NULL, CONSTRAINT "UQ_3379e3b123dac5ec10734b8cc86" UNIQUE ("slug"));
CREATE TABLE "role" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "name" varchar NOT NULL,
  "description" varchar);
CREATE TABLE "plans" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "name" varchar NOT NULL,
  "display_name" varchar NOT NULL,
  "description" varchar NOT NULL,
  "default_session_secs" integer,
  "escalation_enabled" boolean NOT NULL DEFAULT (0),
  "escalation_min_sessions" integer,
  "escalation_step_percent" integer,
  "escalation_ceiling_secs" integer, CONSTRAINT "UQ_253d25dae4c94ee913bc5ec4850" UNIQUE ("name"));
CREATE TABLE "dump_items" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "sessionId" integer NOT NULL,
  "userId" integer NOT NULL,
  "body" text NOT NULL,
  "type" varchar CHECK( "type" IN ('trash','save') ) NOT NULL, CONSTRAINT "FK_2bc82b74a1b6bb04bf1cf5d8a72" FOREIGN KEY ("sessionId") REFERENCES "sessions" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_4ea61c7f17abae8478b6660f8b1" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION);
CREATE TABLE "session_pauses" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "sessionId" integer NOT NULL,
  "paused_at" datetime NOT NULL,
  "resumed_at" datetime,
  "duration_secs" integer, CONSTRAINT "FK_e5a88a91370d68ecaee5910a3e8" FOREIGN KEY ("sessionId") REFERENCES "sessions" ("id") ON DELETE CASCADE ON UPDATE NO ACTION);
CREATE INDEX "IDX_session_pauses_expiry" ON "session_pauses" ("paused_at",
  "sessionId") WHERE "resumed_at" IS NULL AND "duration_secs" IS NULL;
CREATE UNIQUE INDEX "UQ_session_pauses_open" ON "session_pauses" ("sessionId") WHERE "resumed_at" IS NULL AND "duration_secs" IS NULL;
CREATE TABLE "reflections" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "sessionId" integer NOT NULL,
  "userId" integer NOT NULL,
  "body" text NOT NULL, CONSTRAINT "REL_552e48ca2dcb1c6bc9da5aa992" UNIQUE ("sessionId"), CONSTRAINT "FK_552e48ca2dcb1c6bc9da5aa9925" FOREIGN KEY ("sessionId") REFERENCES "sessions" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_99aa8a291d45c98a274cb3ee38d" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION);
CREATE TABLE "sessions" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "userId" integer NOT NULL,
  "topicId" integer NOT NULL,
  "started_at" datetime NOT NULL,
  "ended_at" datetime,
  "duration_secs" integer NOT NULL DEFAULT (0),
  "net_focus_secs" integer NOT NULL DEFAULT (0),
  "target_secs" integer NOT NULL,
  "hit_goal" boolean NOT NULL DEFAULT (0),
  "status" varchar CHECK( "status" IN ('active','completed','saved') ) NOT NULL DEFAULT ('active'),
  "auto_closed_at" datetime,
  "notes" text,
  "focus_rating" integer, CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_f0580c871eb910043f01543dda2" FOREIGN KEY ("topicId") REFERENCES "topics" ("id") ON DELETE CASCADE ON UPDATE NO ACTION);
CREATE INDEX "IDX_sessions_owner_history" ON "sessions" ("userId",
  "status",
  "ended_at") ;
CREATE UNIQUE INDEX "UQ_sessions_active_owner" ON "sessions" ("userId") WHERE "status" = 'active';
CREATE TABLE "edges" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "userId" integer NOT NULL,
  "from_topic_id" integer NOT NULL,
  "to_topic_id" integer NOT NULL, CONSTRAINT "UQ_edges_owner_endpoints" UNIQUE ("userId",
  "from_topic_id",
  "to_topic_id"), CONSTRAINT "CHK_edges_distinct_topics" CHECK ("from_topic_id" <> "to_topic_id"), CONSTRAINT "FK_336c4e6ecc39275c80d2c949b22" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_0f6429d0edca8acb8293c97fc21" FOREIGN KEY ("from_topic_id") REFERENCES "topics" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_5dfa52f8a1a5eecd3279555c135" FOREIGN KEY ("to_topic_id") REFERENCES "topics" ("id") ON DELETE CASCADE ON UPDATE NO ACTION);
CREATE TABLE "topics" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "label" varchar NOT NULL,
  "color" varchar,
  "parent_id" integer,
  "userId" integer NOT NULL, CONSTRAINT "FK_645ec03b0df564bed249402a16e" FOREIGN KEY ("parent_id") REFERENCES "topics" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_11c35bc274f3e1af9bf6ccb3950" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION);
CREATE TABLE "users" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "created_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  "username" varchar NOT NULL,
  "email" varchar NOT NULL,
  "auth_version" integer NOT NULL DEFAULT (0),
  "email_verified_at" datetime,
  "password" varchar NOT NULL,
  "profileId" integer,
  "planId" integer,
  "avg_session_secs" integer NOT NULL DEFAULT (0),
  "total_sessions" integer NOT NULL DEFAULT (0), CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "REL_b1bda35cdb9a2c1b777f5541d8" UNIQUE ("profileId"), CONSTRAINT "FK_b1bda35cdb9a2c1b777f5541d87" FOREIGN KEY ("profileId") REFERENCES "profile" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_56f2aa669ddbe83eab8a25898b2" FOREIGN KEY ("planId") REFERENCES "plans" ("id") ON DELETE SET NULL ON UPDATE NO ACTION);
CREATE TABLE "progression_settings" ("userId" integer PRIMARY KEY NOT NULL,
  "escalationEnabled" boolean NOT NULL,
  "updated_at" datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP), CONSTRAINT "FK_f66503ebcba376e5b3ba4ed433b" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION);
CREATE TABLE "REL_SYSTEM_ROLE_PERMISSION" ("roleId" integer NOT NULL,
  "permissionId" integer NOT NULL, CONSTRAINT "FK_a7b15f4c5ba6adc667c79680f47" FOREIGN KEY ("roleId") REFERENCES "role" ("id") ON DELETE CASCADE ON UPDATE CASCADE, CONSTRAINT "FK_f9477ece11222ece1403f3297ab" FOREIGN KEY ("permissionId") REFERENCES "permission" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, PRIMARY KEY ("roleId",
  "permissionId"));
CREATE INDEX "IDX_a7b15f4c5ba6adc667c79680f4" ON "REL_SYSTEM_ROLE_PERMISSION" ("roleId") ;
CREATE INDEX "IDX_f9477ece11222ece1403f3297a" ON "REL_SYSTEM_ROLE_PERMISSION" ("permissionId") ;
CREATE TABLE "REL_USER_ROLE" ("usersId" integer NOT NULL,
  "roleId" integer NOT NULL, CONSTRAINT "FK_bba53b7e1ade3d13d4dab93f3f2" FOREIGN KEY ("usersId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE, CONSTRAINT "FK_b073372ed37d53655730e0f5469" FOREIGN KEY ("roleId") REFERENCES "role" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, PRIMARY KEY ("usersId",
  "roleId"));
CREATE INDEX "IDX_bba53b7e1ade3d13d4dab93f3f" ON "REL_USER_ROLE" ("usersId") ;
CREATE INDEX "IDX_b073372ed37d53655730e0f546" ON "REL_USER_ROLE" ("roleId") ;
CREATE TABLE auth_rate_limits (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires_at TEXT NOT NULL
);
