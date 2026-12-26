# intenti

Focus and learning tracker: Nuxt/Vue frontend, NestJS/TypeORM API, PostgreSQL, Redis, and Liquibase-managed schema changes.

For the standalone macOS, Windows and Linux apps with local NestJS and SQLite, see the [desktop build guide](apps/desktop/README.md).

## Where your work lives in the private beta

**Desktop.** Create a local account on each computer. Sign in with your local username or email and password, even offline. The SQLite database is unencrypted. Anyone who can read the file can read your notes. Protect your operating system account, use disk encryption and [back up the database while intenti is closed](apps/desktop/README.md#local-accounts-and-data). There is no email password reset for local accounts.

**Web and installed PWA.** Register with your invitation, then sign in with your hosted username or email and password. Both use the same server account. Installing the PWA does not create an offline copy of your work. Stay connected to save changes. If you lose your connection, keep a copy of unsaved text and check that the save succeeds after reconnecting.

Using the same email on desktop and web does not link accounts, share passwords or sync notes. Resetting a web password leaves your desktop password unchanged. Downloading a note gives you a Markdown copy of that note, not a full account backup.

## Run the whole project with Docker

Requires Docker with Compose v2. No local Node.js, Java, or Liquibase installation is needed for the containers.

1. From this directory, copy `.env.example` to `.env`.
2. Set `TOKEN_SECRET` in `.env` to a private random value of at least 32 characters. For example, generate one with `openssl rand -hex 32`. Adjust database credentials or host ports if needed.
3. Start the stack:

```sh
docker compose up --build -d
```

- Web: http://localhost:3000
- Admin: http://127.0.0.1:3002
- API documentation: http://localhost:3001/docs
- API health: http://localhost:3001/api/health
- Web also forwards `/api/*` to the API inside the Compose network, so browser code can use the same origin.

The UI currently contains prototype screens; starting the containers does not complete the pending UI/API integration.

Startup order is PostgreSQL readiness → Liquibase update → idempotent default-plan seed → API readiness (database and Redis) → web and admin. Redis starts alongside PostgreSQL. Liquibase and the seed job exit with code 0 when successful; that is expected. If either fails, the API and web do not start.

API and web use multi-stage builds and run as non-root users. Only the application outputs and runtime dependencies are included in their final images. Changelogs are mounted read-only into the pinned Liquibase 4.33.0 image, which includes the PostgreSQL driver.

## Admin panel

### Private beta

Signed-out web visitors can request an invitation or send feedback at `/`. Existing users can still sign in. Local desktop registration is independent. Apply Liquibase 009 before publishing the site. Follow the [beta operator guide](apps/admin/README.md#private-beta) for first administrator setup, invitation delivery and installer links.

Docker Compose starts [intenti Admin](http://127.0.0.1:3002) alongside the web app. To build or update just the admin service and start its dependencies, run `docker compose up --build -d admin`. See the [admin setup guide](apps/admin/README.md) for account provisioning, permissions, and API configuration.

## Everyday commands

```sh
docker compose ps -a
docker compose logs -f api web liquibase
docker compose up --build -d
docker compose down
```

PostgreSQL and Redis retain their data in project-scoped named volumes across `down` and subsequent startup. Host ports bind to loopback by default. For intentional LAN testing, set `WEB_BIND_ADDRESS` to the host LAN address in the root `.env`. To change port numbers, change `WEB_PORT`, `API_PORT`, `ADMIN_PORT`, `DB_PORT`, and `REDIS_PORT` in the root `.env`. The root `.env` configures Compose; `apps/api/.env` is used only when running the API directly on the host.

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


## Application screens and deployment preparation

The web app includes authentication/onboarding, the automatic topic map, topic/connection management, active-session notes and brain dumps, reflections, paginated session history, profile/progression settings and a focus-progress overview. See [frontend architecture](apps/web/docs/architecture.md) for layer conventions and feature documentation.

Host development uses Node 22.23.5 from `.nvmrc`; both application containers pin that release. Dependency lockfiles include patched Nuxt/Vue and audited transitive overrides. Development tools are disabled by default.

Apply Liquibase change 005 before deploying account recovery. Configure `RESEND_API_KEY`, `AUTH_MAIL_FROM` and `AUTH_PUBLIC_WEB_URL` for password-reset and verification mail. Configure public HTTPS and per-client authentication limits at a trusted ingress; the internal API also enforces shared account/network limits. Existing accounts remain usable while unverified. See [API recovery and deployment notes](apps/api/README.md#account-recovery-and-verification).

Local validation covers frontend lint/type checks and 468 tests, backend type/build checks and 14 unit / 67 integration tests, zero known dependency advisories in both applications, Compose configuration, and browser checks against an isolated PostgreSQL fixture with a test mailbox. It does not certify production mail delivery or replace applying Liquibase through its container on the deployment database. Real mail delivery, production secrets/domain/HTTPS and deployment backups remain operator-owned launch tasks.
