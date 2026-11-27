--liquibase formatted sql

--changeset lockedin:004-progression-settings dbms:postgresql
CREATE TABLE "progression_settings" (
 "userId" integer PRIMARY KEY REFERENCES "users" ("id") ON DELETE CASCADE,
 "escalationEnabled" boolean NOT NULL,
 "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);

--rollback DROP TABLE "progression_settings";
