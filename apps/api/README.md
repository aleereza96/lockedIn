# lockedIn backend

NestJS 11, TypeORM, PostgreSQL, Redis and Winston. Requires Node.js 22 or later.

## Local setup

For the full containerized stack, follow the repository root README. Docker Compose runs Liquibase and seeds the default plans before starting the API and web.

To run the API on the host instead:

1. Configure the root `.env` from `.env.example` for Compose, including `TOKEN_SECRET`.
2. From the repository root, run `docker compose up -d postgres redis`, then `docker compose run --rm liquibase update`.
3. From `apps/api`, run `npm ci`, copy `.env.example` to `.env`, and set its signing secret and database credentials to match your root configuration. Host-side connections use `localhost`.
4. Run `npm run seed:plans`, then `npm run start:dev`.

API prefix: `/api`. Swagger documentation: `/docs`. `GET /api/health` is public and checks PostgreSQL and the Redis backing store.

Configuration is validated at startup. JWT expiration (`ACCESS_TOKEN_EXPIRES_IN`) is in seconds; cache expiration (`CACHE_TTL_MS`) is in milliseconds. TypeORM synchronization and automatic migrations are disabled. The old `CZ_*` variables are replaced by the names in `.env.example`.

## Database changes

Liquibase owns schema versioning in `database/changelog/` at the repository root. TypeORM migration classes and commands have been replaced with canonical SQL changesets and explicit SQL rollback statements. Entity registration remains in `src/app/common/database/entities.ts` for application access and reference-data seeds.

From the root, use `docker compose run --rm liquibase validate`, `update-sql`, or `update`. Add new SQL changesets and ordered includes instead of modifying applied changesets. See the root README for safe adoption of an existing TypeORM-created database; the initial changeset does not automatically baseline existing tables.

The schema contains 11 entity tables, two relation tables, enum types, foreign keys and edge constraints. `User.profileId` owns the optional profile relation; `User.planId` is optional until onboarding chooses a plan. Roles own the role/permission join table, and users own the user/role join table.

## Logging and cache

Winston supplies Nest's application logger and writes timestamped JSON to stdout. `LOG_LEVEL` defaults to `info`. The global exception filter handles unexpected exceptions and HTTP exceptions without logging request bodies, authorization headers or query strings.

The global cache uses Redis through Keyv and cache-manager. There is no in-memory production fallback. Token revocation uses hashed per-token keys with the token's remaining lifetime, so logging out multiple tokens does not overwrite previous revocations. Revocation accesses the backing store directly so cache errors cannot silently become authentication cache misses. Redis stores are disconnected on application shutdown.

## Validation

```sh
npm run build
npm run typecheck
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

The integration suite resolves the full Nest module graph using an injected test data source and memory cache; it also applies/reverts/reapplies the canonical SQL changesets in embedded PostgreSQL (PGlite), checking foreign keys and cascading deletion. It does not substitute for testing a deployed PostgreSQL server and Redis connection.

## Current scope

Backend foundation, accounts/plans, and topic/edge management are implemented. Session lifecycle, reflections, dumps and progression are subsequent work. Those unfinished services continue to return HTTP 501.

## Accounts and plans

Successful responses use `{ payload, timestamp }`. Register with `POST /api/auth/register`:

```json
{
	"username": "learner",
	"email": "learner@example.com",
	"password": "ChooseAStrongPassword123!",
	"confirmPassword": "ChooseAStrongPassword123!"
}
```

Username and email are normalized to lowercase and trimmed. Passwords require the existing strong-password policy and at most 72 UTF-8 bytes for bcrypt. Duplicate usernames or emails return 409; user and profile creation roll back together on failure. Registration leaves the plan unselected for onboarding.

`POST /api/auth/login` accepts `{ "username": "learner@example.com", "password": "..." }`; the username field also accepts a username. Registration and login return `payload.token.accessToken`. Send it as `Authorization: Bearer <token>` for protected endpoints:

- `GET /api/auth/me`: safe account details, selected plan, average duration and session count.
- `GET /api/plans`: paginated available plans. Supports `page`, `limit` (1–100), `sortBy`, `sortOrder`, and `keyword`.
- `POST /api/plans/:id`: choose a plan. With no sessions, initialize the average from the new plan (Growth: 600 seconds; business: zero until the user chooses a session target). Once sessions exist, switching plans preserves history and the average. Re-selecting the same plan is a no-op.
- `POST /api/auth/logout`: revoke only the supplied token until expiration. Other logged-in sessions remain valid. Renaming a user preserves their tokens; deleting their account invalidates them.

`/api/admin/plans` provides create/list/detail/update/delete operations, gated by active `admin.plans.*` permissions. Invalid escalation configurations return 400, duplicate names return 409, and deleting an assigned plan returns 409. User management remains under `/api/admin/users` with its existing permissions. New accounts have no admin grants.

`npm run seed:plans` is idempotent and never overwrites existing plans. Run it explicitly after migrations; the compiled deployment command is `npm run seed:plans:prod`. The Growth default is 10 minutes with escalation eligible after 3 sessions at a 25% increment; business has no default duration and escalation disabled. Escalation calculation and session accounting are future work.

The account API integration tests exercise actual TypeORM repositories against embedded PostgreSQL and use an isolated memory cache for revocation. They cover registration rollback, credential failures, permissions, plan selection and CRUD, account deletion and token revocation. Production Redis connectivity remains a separate environment check.

## Topics and connections

All graph routes require a bearer token. Topic and edge IDs in these APIs are numeric. Owners are taken from the authenticated account; user requests cannot supply `userId`.

- `POST /api/topics`: create with `{ "label": "Waves", "color": "#7C6FE8", "parentId": 1 }`. Color and parent are optional and nullable. Labels are trimmed, non-empty and at most 200 characters.
- `GET /api/topics`: list the current user's topics, with the same pagination and keyword conventions as plans. Sort by `id`, `label`, `createdAt`, or `updatedAt`.
- `GET /api/topics/:id`: retrieve a topic and its study summary.
- `PUT /api/topics/:id`: update label, color or parent. Set `parentId` or `color` to `null` to clear it. Parents must belong to the same owner; self-parenting and ancestor cycles return 400.
- `DELETE /api/topics/:id`: delete a topic. Existing database rules detach its children (they become roots) and cascade deletion to its edges, sessions, reflections, pauses and dump items. Descendant topics are preserved.

Topic summaries count only `completed` and `saved` sessions, summing `netFocusSecs`. Active sessions are excluded. Responses contain persisted creation timestamps and default to zero totals when no sessions are logged. Listing uses batched aggregation, including owner conditions; arbitrary relation expansion is not supported.

`/api/admin/topics` supports the same CRUD operations behind `admin.topics.create/read/update/delete` permissions. Admin creation requires `userId`. Ownership is fixed after creation: an update that supplies a different owner returns 409. Admin parents must still have the topic's owner.

Connections use directed `fromTopicId` and `toTopicId` pairs:

- `POST /api/edges`: create with `{ "fromTopicId": 1, "toTopicId": 2 }`.
- `GET /api/edges`: list the current user's edges, with pagination; sort by `id`, `createdAt`, `updatedAt`, `fromTopicId`, or `toTopicId`.
- `GET /api/edges/:id`, `PUT /api/edges/:id`, `DELETE /api/edges/:id`: read, change endpoints, or remove a connection.

Both endpoints must be owned by the current user. Missing or inaccessible topics and edges return the same 404 response. Self-connections return 400 and duplicate ordered pairs return 409. Reverse-direction connections are allowed; unlike topic parents, ordinary connections may form cycles. Database uniqueness/check constraints also reject duplicate pairs and self-connections outside the service.

Graph writes acquire a shared per-owner transaction lock so concurrent parent changes cannot create hierarchy cycles. The same lock coordinates edge edits and topic deletion. Run `docker compose run --rm liquibase update` from the repository root to apply the new edge constraints before using these endpoints. The edge changeset preserves data and fails if existing duplicate/self-connections violate the constraints; it does not silently delete them.
