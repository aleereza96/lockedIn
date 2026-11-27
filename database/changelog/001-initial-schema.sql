--liquibase formatted sql

--changeset lockedin:001-initial-schema dbms:postgresql
CREATE TABLE "profile" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "firstName" character varying NOT NULL, "lastName" character varying NOT NULL, "email" character varying, "avatar" character varying NOT NULL, CONSTRAINT "PK_3dd8bfc97e4a77c70971591bdcb" PRIMARY KEY ("id"));

CREATE TABLE "permission" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "slug" character varying NOT NULL, "description" character varying NOT NULL, "active" boolean NOT NULL, CONSTRAINT "UQ_3379e3b123dac5ec10734b8cc86" UNIQUE ("slug"), CONSTRAINT "PK_3b8b97af9d9d8807e41e6f48362" PRIMARY KEY ("id"));

CREATE TABLE "role" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying NOT NULL, "description" character varying, CONSTRAINT "PK_b36bcfe02fc8de3c57a8b2391c2" PRIMARY KEY ("id"));

CREATE TABLE "plans" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying NOT NULL, "display_name" character varying NOT NULL, "description" character varying NOT NULL, "default_session_secs" integer, "escalation_enabled" boolean NOT NULL DEFAULT false, "escalation_min_sessions" integer, "escalation_step_percent" integer, "escalation_ceiling_secs" integer, CONSTRAINT "UQ_253d25dae4c94ee913bc5ec4850" UNIQUE ("name"), CONSTRAINT "PK_3720521a81c7c24fe9b7202ba61" PRIMARY KEY ("id")); COMMENT ON COLUMN "plans"."default_session_secs" IS 'Starting session length in seconds. null means user sets their own.'; COMMENT ON COLUMN "plans"."escalation_min_sessions" IS 'Minimum sessions logged before suggestions start showing.'; COMMENT ON COLUMN "plans"."escalation_step_percent" IS 'How much longer to suggest each time, as a percentage of current average.'; COMMENT ON COLUMN "plans"."escalation_ceiling_secs" IS 'Stop suggesting beyond this duration. null means no ceiling.';

CREATE TYPE "dump_items_type_enum" AS ENUM('trash', 'save');

CREATE TABLE "dump_items" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "sessionId" integer NOT NULL, "userId" integer NOT NULL, "body" text NOT NULL, "type" "dump_items_type_enum" NOT NULL, CONSTRAINT "PK_6eebf9c9e5707f71e237ce53b14" PRIMARY KEY ("id"));

CREATE TABLE "session_pauses" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "sessionId" integer NOT NULL, "paused_at" TIMESTAMP WITH TIME ZONE NOT NULL, "resumed_at" TIMESTAMP WITH TIME ZONE, "duration_secs" integer, CONSTRAINT "PK_0a2451cfb09f83e5494dd460fcb" PRIMARY KEY ("id")); COMMENT ON COLUMN "session_pauses"."duration_secs" IS 'Computed on resume or session close';

CREATE TABLE "reflections" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "sessionId" integer NOT NULL, "userId" integer NOT NULL, "body" text NOT NULL, CONSTRAINT "REL_552e48ca2dcb1c6bc9da5aa992" UNIQUE ("sessionId"), CONSTRAINT "PK_4154d824fef84e88b13fbe26b06" PRIMARY KEY ("id"));

CREATE TYPE "sessions_status_enum" AS ENUM('active', 'completed', 'saved');

CREATE TABLE "sessions" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" integer NOT NULL, "topicId" integer NOT NULL, "started_at" TIMESTAMP WITH TIME ZONE NOT NULL, "ended_at" TIMESTAMP WITH TIME ZONE, "duration_secs" integer NOT NULL DEFAULT '0', "net_focus_secs" integer NOT NULL DEFAULT '0', "target_secs" integer NOT NULL, "hit_goal" boolean NOT NULL DEFAULT false, "status" "sessions_status_enum" NOT NULL DEFAULT 'active', "auto_closed_at" TIMESTAMP WITH TIME ZONE, "notes" text, "focus_rating" integer, CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id")); COMMENT ON COLUMN "sessions"."focus_rating" IS '0 = struggled, 1 = okay, 2 = deep focus';

CREATE TABLE "edges" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" integer NOT NULL, "from_topic_id" integer NOT NULL, "to_topic_id" integer NOT NULL, CONSTRAINT "PK_46bb3dd9779f5e6d0d2200cc1b0" PRIMARY KEY ("id"));

CREATE TABLE "topics" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "label" character varying NOT NULL, "color" character varying, "parent_id" integer, "userId" integer NOT NULL, CONSTRAINT "PK_e4aa99a3fa60ec3a37d1fc4e853" PRIMARY KEY ("id"));

CREATE TABLE "users" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "username" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "profileId" integer, "planId" integer, "avg_session_secs" integer NOT NULL DEFAULT '0', "total_sessions" integer NOT NULL DEFAULT '0', CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "REL_b1bda35cdb9a2c1b777f5541d8" UNIQUE ("profileId"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")); COMMENT ON COLUMN "users"."avg_session_secs" IS 'Rolling average session length. Seeded from plan.defaultSessionSecs on registration.'; COMMENT ON COLUMN "users"."total_sessions" IS 'Incremented on every session end. Used to check escalation eligibility.';

CREATE TABLE "REL_SYSTEM_ROLE_PERMISSION" ("roleId" integer NOT NULL, "permissionId" integer NOT NULL, CONSTRAINT "PK_6ed4025bc7e3361ac2a5e296e59" PRIMARY KEY ("roleId", "permissionId"));

CREATE TABLE "REL_USER_ROLE" ("usersId" integer NOT NULL, "roleId" integer NOT NULL, CONSTRAINT "PK_0352271a1452febe410444c3a69" PRIMARY KEY ("usersId", "roleId"));

ALTER TABLE "dump_items" ADD CONSTRAINT "FK_2bc82b74a1b6bb04bf1cf5d8a72" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "dump_items" ADD CONSTRAINT "FK_4ea61c7f17abae8478b6660f8b1" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "session_pauses" ADD CONSTRAINT "FK_e5a88a91370d68ecaee5910a3e8" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "reflections" ADD CONSTRAINT "FK_552e48ca2dcb1c6bc9da5aa9925" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "reflections" ADD CONSTRAINT "FK_99aa8a291d45c98a274cb3ee38d" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "sessions" ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "sessions" ADD CONSTRAINT "FK_f0580c871eb910043f01543dda2" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "edges" ADD CONSTRAINT "FK_336c4e6ecc39275c80d2c949b22" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "edges" ADD CONSTRAINT "FK_0f6429d0edca8acb8293c97fc21" FOREIGN KEY ("from_topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "edges" ADD CONSTRAINT "FK_5dfa52f8a1a5eecd3279555c135" FOREIGN KEY ("to_topic_id") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "topics" ADD CONSTRAINT "FK_645ec03b0df564bed249402a16e" FOREIGN KEY ("parent_id") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE "topics" ADD CONSTRAINT "FK_11c35bc274f3e1af9bf6ccb3950" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "users" ADD CONSTRAINT "FK_b1bda35cdb9a2c1b777f5541d87" FOREIGN KEY ("profileId") REFERENCES "profile"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE "users" ADD CONSTRAINT "FK_56f2aa669ddbe83eab8a25898b2" FOREIGN KEY ("planId") REFERENCES "plans"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE "REL_SYSTEM_ROLE_PERMISSION" ADD CONSTRAINT "FK_a7b15f4c5ba6adc667c79680f47" FOREIGN KEY ("roleId") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "REL_SYSTEM_ROLE_PERMISSION" ADD CONSTRAINT "FK_f9477ece11222ece1403f3297ab" FOREIGN KEY ("permissionId") REFERENCES "permission"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE "REL_USER_ROLE" ADD CONSTRAINT "FK_bba53b7e1ade3d13d4dab93f3f2" FOREIGN KEY ("usersId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "REL_USER_ROLE" ADD CONSTRAINT "FK_b073372ed37d53655730e0f5469" FOREIGN KEY ("roleId") REFERENCES "role"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

CREATE INDEX "IDX_a7b15f4c5ba6adc667c79680f4" ON "REL_SYSTEM_ROLE_PERMISSION" ("roleId");

CREATE INDEX "IDX_f9477ece11222ece1403f3297a" ON "REL_SYSTEM_ROLE_PERMISSION" ("permissionId");

CREATE INDEX "IDX_bba53b7e1ade3d13d4dab93f3f" ON "REL_USER_ROLE" ("usersId");

CREATE INDEX "IDX_b073372ed37d53655730e0f546" ON "REL_USER_ROLE" ("roleId");

--rollback DROP TABLE "REL_USER_ROLE" CASCADE;
--rollback DROP TABLE "REL_SYSTEM_ROLE_PERMISSION" CASCADE;
--rollback DROP TABLE "users" CASCADE;
--rollback DROP TABLE "topics" CASCADE;
--rollback DROP TABLE "edges" CASCADE;
--rollback DROP TABLE "sessions" CASCADE;
--rollback DROP TABLE "reflections" CASCADE;
--rollback DROP TABLE "session_pauses" CASCADE;
--rollback DROP TABLE "dump_items" CASCADE;
--rollback DROP TABLE "plans" CASCADE;
--rollback DROP TABLE "role" CASCADE;
--rollback DROP TABLE "permission" CASCADE;
--rollback DROP TABLE "profile" CASCADE;
--rollback DROP TYPE "sessions_status_enum";
--rollback DROP TYPE "dump_items_type_enum";
