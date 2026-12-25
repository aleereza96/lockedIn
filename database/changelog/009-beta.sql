--liquibase formatted sql

--changeset intenti:009-beta dbms:postgresql
CREATE TABLE beta_requests (
 id serial PRIMARY KEY,
 email varchar(254) UNIQUE NOT NULL,
 requested_at timestamptz NOT NULL DEFAULT now(),
 invite_digest text,
 expires_at timestamptz,
 accepted_at timestamptz
);
CREATE TABLE beta_feedback (
 id serial PRIMARY KEY,
 message varchar(2000) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
--rollback DROP TABLE beta_feedback;
--rollback DROP TABLE beta_requests;
