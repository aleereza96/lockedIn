# lockedIn

Focus and learning tracker: Nuxt/Vue frontend, NestJS/TypeORM API, PostgreSQL, Redis, and Liquibase-managed schema changes.

## Run the whole project with Docker

Requires Docker with Compose v2. No local Node.js, Java, or Liquibase installation is needed for the containers.

1. From this directory, copy `.env.example` to `.env`.
2. Set `TOKEN_SECRET` in `.env` to a private random value of at least 32 characters. For example, generate one with `openssl rand -hex 32`. Adjust database credentials or host ports if needed.
3. Start the stack:

```sh
docker compose up --build -d
```

- Web: http://localhost:3000
- API documentation: http://localhost:3001/docs
- API health: http://localhost:3001/api/health
- Web also forwards `/api/*` to the API inside the Compose network, so browser code can use the same origin.

The UI currently contains prototype screens; starting the containers does not complete the pending UI/API integration.

Startup order is PostgreSQL readiness → Liquibase update → idempotent default-plan seed → API readiness (database and Redis) → web. Redis starts alongside PostgreSQL. Liquibase and the seed job exit with code 0 when successful; that is expected. If either fails, the API and web do not start.

API and web use multi-stage builds and run as non-root users. Only the application outputs and runtime dependencies are included in their final images. Changelogs are mounted read-only into the pinned Liquibase 4.33.0 image, which includes the PostgreSQL driver.

## Everyday commands

```sh
docker compose ps -a
docker compose logs -f api web liquibase
docker compose up --build -d
docker compose down
```

PostgreSQL and Redis retain their data in project-scoped named volumes across `down` and subsequent startup. Host ports bind to loopback; change `WEB_PORT`, `API_PORT`, `DB_PORT`, and `REDIS_PORT` in the root `.env` to avoid conflicts. The root `.env` configures Compose; `apps/api/.env` is used only when running the API directly on the host.

## Schema versioning

Liquibase is the sole schema versioning tool. TypeORM remains the ORM, with synchronization and automatic migrations disabled.

The root changelog is `database/changelog/db.changelog-master.xml`. SQL changesets live beside it and contain explicit rollback statements. Add a new versioned SQL file and an ordered include in the root changelog for each schema change; do not edit a changeset after it has been applied.

Run Liquibase entirely through Docker:

```sh
docker compose run --rm liquibase validate
docker compose run --rm liquibase status
docker compose run --rm liquibase update-sql
docker compose run --rm liquibase update
```

For an explicit deployment update, stop the API and web, apply the schema update, then start the stack again. The one-off `run` command does not stop an already-running API. The initial-schema rollback drops application tables, so only use it on a disposable database. Rollback SQL can be previewed with `docker compose run --rm liquibase rollback-count-sql --count=1`.

### Existing databases from the earlier TypeORM setup

The initial Liquibase changeset targets an empty application schema. This setup preserves existing Compose volume names and never resets or silently baselines a database. If the old TypeORM migrations already ran, the initial changeset will fail rather than overwrite tables.

For that case, back up the database, compare its schema against `001-initial-schema.sql` and `002-edge-constraints.sql`, and baseline only the changesets that exactly match before applying anything pending. This is a separate, reviewed adoption step; starting a fresh database is not required to keep existing data.

## Backend development and tests

See `apps/api/README.md` for API flows and host-based development. Plan seeds remain explicit application reference-data operations; schema structure belongs in Liquibase.

```sh
cd apps/api
npm ci
npm run build
npm run typecheck
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

The SQL integration tests read the same canonical changeset files and exercise their schema and rollback statements using embedded PostgreSQL. They do not emulate Liquibase tracking, checksums, or locking; those require the Liquibase container against PostgreSQL.
