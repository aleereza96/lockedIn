--liquibase formatted sql

--changeset lockedin:002-edge-constraints dbms:postgresql
ALTER TABLE "edges" ADD CONSTRAINT "UQ_edges_owner_endpoints" UNIQUE ("userId", "from_topic_id", "to_topic_id");

ALTER TABLE "edges" ADD CONSTRAINT "CHK_edges_distinct_topics" CHECK ("from_topic_id" <> "to_topic_id");

--rollback ALTER TABLE "edges" DROP CONSTRAINT "CHK_edges_distinct_topics";
--rollback ALTER TABLE "edges" DROP CONSTRAINT "UQ_edges_owner_endpoints";
