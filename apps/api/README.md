# lockedIn backend

NestJS 11, TypeORM, PostgreSQL, Redis and Winston. Use Node.js 22.23.5 (`nvm use` from the repository root); containers pin the same version. The supported engine range is recorded in package.json.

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

Apply change 006 before running the updated API. It assigns independent UUIDs to topics, edges, sessions, notes, pauses, dumps and reflections. Numeric keys remain local. Versions start at zero and represent acknowledged revisions, so ordinary saves leave them unchanged. The API still physically removes records. Triggers retain owner-scoped deletion metadata in `sync_tombstones` without copying content. Clearing an embedded note instead sets `sessions.note_deleted_at`. No cloud transfer occurs.

Back up the database before upgrading. Repeating an update preserves IDs. Rolling back 006 removes the sync fields and tombstones, so reapplying after rollback generates new UUIDs. Preserve a full backup of the upgraded database before any downgrade if the IDs have been shared.

From the root, use `docker compose run --rm liquibase validate`, `update-sql`, or `update`. Add new SQL changesets and ordered includes instead of modifying applied changesets. See the root README for safe adoption of an existing TypeORM-created database; the initial changeset does not automatically baseline existing tables.

The schema contains 12 entity tables, two relation tables, enum types, foreign keys and edge constraints. `User.profileId` owns the optional profile relation; `User.planId` is optional until onboarding chooses a plan. Roles own the role/permission join table, and users own the user/role join table.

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

Backend foundation, accounts/plans, topic/edge management, and session lifecycle are implemented. Reflections, brain dumps and progression suggestions are implemented. All currently scoped backend services are complete. Those unfinished services continue to return HTTP 501.

## Accounts and plans

Successful responses use `{ payload, timestamp }`. During the hosted private beta, include the emailed 32-character `invitation` code and the matching email address in `POST /api/auth/register`. The example below is for open development registration.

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

`npm run seed:plans` is idempotent and never overwrites existing plans. Run it explicitly after migrations; the compiled deployment command is `npm run seed:plans:prod`. The Growth default is 10 minutes with escalation eligible after 3 sessions at a 25% increment; business has no default duration and escalation disabled. Escalation suggestions and session accounting are implemented below.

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

## Sessions and pauses

Run the new `003-session-lifecycle.sql` Liquibase changeset before using the updated API. It adds a unique active-session index per owner, one open-pause index per session, and indexes for timeout processing and history. Existing conflicting records cause migration failure rather than being silently rewritten.

Choose a plan and create a topic first. All lifecycle timestamps and final statuses are server-owned. The earlier placeholder request fields `startedAt`, `endedAt` and `status` are no longer accepted. Start with:

```json
{ "topicId": 1, "targetSecs": 1500 }
```

- `POST /api/sessions/start`: starts one active session per account. `targetSecs` is optional for plans with a default duration: the current rolling average is used, falling back to the plan duration. Plans with no default require an explicit target. Targets must be integer seconds from 1 to 86400. A second active session returns 409; missing or inaccessible topics return 404.
- `POST /api/sessions/pause` and `/resume`: send `{ "sessionId": 1 }`. Repeating pause while already paused, or resume while already running, is harmless. An explicit ID ensures delayed requests cannot affect a newer session. Each pause is stored individually.
- `PUT /api/sessions/notes`: send `{ "sessionId": 1, "notes": "Working notes" }`. Notes persist mid-session; an empty string clears them. Updates to ended sessions return 409.
- `POST /api/sessions/stop`: send `{ "sessionId": 1, "notes": "Optional final notes" }`. Manually ended sessions are `completed`, including sessions ended early. Repeating stop returns the original record and does not overwrite notes or count the session twice. Sessions already auto-closed remain `saved`.
- `GET /api/sessions/active-session`: returns a live snapshot or `null`. It recovers state across page changes and API restarts. A paused session remains `active` with `isPaused: true`.
- `GET /api/sessions` and `/api/sessions/:id`: retrieve the current user's history or a specific session, with pause details. History supports pagination and keyword search over topic labels and notes. Missing and other users' sessions both return 404.

`durationSecs` is wall-clock elapsed time including pauses. `netFocusSecs` subtracts pause intervals before rounding down to seconds. `hitGoal` uses net focus time. Active snapshots compute live totals; finalized totals are persisted. When a session ends while paused, its last pause keeps `resumedAt: null` and stores its finalized duration.

A worker checks up to 100 expired paused sessions every minute. A pause lasting 30 minutes causes automatic closure with `status: saved`; unpaused sessions do not expire. `endedAt` is exactly the pause deadline, while `autoClosedAt` records when closure was processed. A delayed worker never credits extra focus time. Active/detail reads and lifecycle actions also check expiration; a late resume returns 409 after committing the saved record. Processing recovers from persisted pause rows after restart and is safe across multiple API instances through owner row locks and database uniqueness constraints.

Session finalization refreshes `totalSessions` from all completed/saved records and `avgSessionSecs` from the last five logged sessions' net focus seconds (rounded to the nearest second). Deleting sessions or cascading a topic deletion refreshes these values. With no history, the average resets to the selected plan default, or zero. Escalation suggestions and reflection submission are separate services described below.

Existing admin routes now work: `GET /api/admin/sessions`, `GET /api/admin/sessions/:id`, `PUT /api/admin/sessions/:id` (pause), and `DELETE /api/admin/sessions/:id`. They retain their existing `admin.session.read/update/delete` permission names. Deleting a session also deletes its pause, reflection and dump rows through existing foreign keys.

Lifecycle tests use an injected clock instead of waiting or accepting client timestamps. They cover fractional pauses, retries, stale IDs, timeout boundaries and recovery, worker sweeps, isolation, history, counters, and the rolling-average window.

## Reflections

`POST /api/reflections` accepts `{ "sessionId": 1, "body": "What I understood in my own words...", "focusRating": 2 }` after an owned session has completed or been saved. The trimmed body must exceed ten characters. Focus rating is optional (`0`, `1`, or `2`; omitted leaves the existing value unchanged) and is stored transactionally on the session.

There is one reflection per session. An identical POST retry returns the original record; changing an existing reflection uses `PUT /api/reflections/:id` instead. Read with `GET /api/reflections`, `GET /api/reflections/:id`, or `GET /api/reflections/session/:sessionId`. User/session ownership is immutable, and other users' records return 404.

Admin reflection list/detail/update/delete retain `admin.reflection.read/update/delete` permissions. Admin deletion removes the reflection while preserving the session and its previously collected focus rating.

## Profiles and administrative services

`GET/PUT /api/profile/me` and `GET/PUT /api/profile/:id` operate only on the current account's profile. `PUT /api/profile/me` recreates an account-owned profile if an administrator previously removed it. The profile contact email does not change the account login email. Admin profile overrides are under `/api/admin/profile/:id`, requiring `admin.profiles.read/update/delete` grants.

`/api/admin/permission` supports permission CRUD with `admin.permissions.create/read/update/delete`. Filters include `keyword` and `active=true|false`. Duplicate slugs return 409. Assigned permissions cannot be deleted until removed from roles.

`/api/admin/role` supports role CRUD using `admin.roles.*`. Permission references must exist, be positive IDs, and have no duplicates. Role responses include their permissions. `PUT` or `DELETE /api/admin/role/:id/users/:userId` assigns or revokes a role idempotently, requiring `admin.roles.assign`. Assigned roles cannot be deleted until detached from users. Active grants are checked from the database on every protected request.

### Provision the first administrator

Use an existing account or follow the [private beta bootstrap steps](../admin/README.md#private-beta) on an isolated fresh installation. Promote the account with the operator-only command below.

```sh
docker compose exec -e BOOTSTRAP_ADMIN_USERNAME=your_username api npm run bootstrap:admin:prod
```

For host development, use `BOOTSTRAP_ADMIN_USERNAME=your_username npm run bootstrap:admin`. Provisioning is idempotent, creates no accounts, and preserves existing disabled permissions. It adds the application permission catalog to the administrator role and attaches the role to the named account. It is never run automatically at startup and has no public HTTP endpoint.

## Brain dumps

`POST /api/dumps` accepts `{ "sessionId": 1, "body": "Remember this later", "type": "save" }` or `type: "trash"`. Thoughts are trimmed and must be non-empty. Users can park thoughts only during an owned active session, including a non-expired pause. If the pause has timed out, the session is saved first and the write returns 409.

Responses contain the session ID and only its saved items. Trash text is retained in the database but is never returned by user creation, list, search, or detail responses. `GET /api/dumps` returns paginated session groups containing saved thoughts; keyword searches filter saved thoughts, and `type=trash` yields no user-visible results. `GET /api/dumps/:sessionId` returns saved items for an owned session, including after it ends. `DELETE /api/dumps/items/:id` removes an owned saved item.

`DELETE /api/dumps/empty-trash` acknowledges the existing action but deliberately retains the hidden trash signals. Admin `/api/admin/dumps` CRUD uses `admin.dumps.create/read/update/delete` grants; admins can inspect retained trash, but cannot assign an entry to an inconsistent owner/session. Owner, session and type remain immutable on admin edits.

## Progression suggestions

Apply Liquibase changeset `004-progression-settings.sql`. `GET /api/progression/suggestion` returns `{ eligible, suggestedTargetSecs, currentAverageSecs, currentTargetSecs, reason }`. Suggestions are computed before a session starts; they do not change the user's plan, target, average, or session history.

Growth uses the plan's eligibility threshold, percentage step and optional ceiling (seeded defaults: three logged sessions and 25%). Recommendations use the last five completed/saved sessions. If those sessions are shorter than their recent targets, the service stays quiet. A suggested duration must exceed both the average and recent targets, and never exceed the plan ceiling or the API's 24-hour target limit. Active sessions and insufficient history suppress suggestions.

`GET /api/progression/settings` returns the effective enabled state and an optional per-user override. `PUT /api/progression/settings` accepts `{ "escalationEnabled": true }`, `false`, or `null` to restore the plan default. Business-plan users can opt in; defaults for a plan with unspecified escalation parameters are three sessions and 25%. Preferences persist in PostgreSQL and are deleted with the account.

To accept a suggestion, pass `suggestedTargetSecs` to the existing session-start endpoint. To keep the current duration, pass that duration instead. No separate accept action is needed and repeated reads do not escalate targets automatically.

## Learning summaries

Topic list/detail responses now include `lastStudiedAt` and `latestReflectionSnippet` in addition to logged-session count and net focus time. The latest valid reflection is selected by study-session completion time, is limited to 280 characters, and never includes another owner's data. Empty topics return null summary fields. These values are derived from session/reflection records, so updating or deleting a reflection is reflected on the next graph query without a separate synchronization job.

## Account recovery and verification

Liquibase change `005-account-recovery.sql` adds account authentication versions, identity-email verification timestamps, single-use action-token hashes and shared rate-limit buckets. Apply it before deploying this API. Existing users retain access and start unverified; verification is a visible account status, not a new login requirement. The profile contact email is independent from `users.email` and cannot verify/change the sign-in identity.

Set `RESEND_API_KEY`, `AUTH_MAIL_FROM` (a sender on a verified Resend domain) and `AUTH_PUBLIC_WEB_URL` (the public HTTPS origin, without a path) in the deployment secret/environment configuration. Compose forwards them to the API. Local HTTP URLs are accepted only in development; production—including Compose—requires an HTTPS public origin. The integration uses [Resend's send-email API](https://resend.com/docs/api-reference/emails/send-email) with idempotency keys and an eight-second timeout. No mail SDK or credentials enter the browser. Missing configuration fails with 503 for known and unknown addresses alike; delivery failures are reported and their newly created token is invalidated. No live delivery is performed by automated tests.

Public endpoints: `POST /auth/forgot-password {email}`, `POST /auth/reset-password {token,password,confirmPassword}`, `POST /auth/request-verification {email}` and `POST /auth/verify-email {token}`. Request responses do not disclose whether an address exists. Reset links expire after 30 minutes; verification links after 24 hours. Only SHA-256 hashes are stored, one active token per purpose/account, with atomic single-use consumption under an account lock. Mail links carry the secret in the URL fragment, and the web screen removes it from history on mount. Expired/invalid/wrong-purpose tokens all fail generically. Successful password reset increments `auth_version`, invalidating all earlier JWTs, and requires a fresh login. Verification never resets passwords or creates a login session. Registration does not automatically send mail; users can explicitly request verification from the sign-in screen.

Authentication endpoints enforce shared PostgreSQL-backed 15-minute limits: ten login/registration attempts per normalized identifier, three mail requests per normalized identifier, and conservative network limits (600 login requests / 60 other auth requests). Keys use HMAC-SHA256 with the token secret, never plaintext emails or IP addresses. Successful attempts count too. Buckets reset on expiry and expired entries are removed. Limits fail closed on database failure and do not rely on process-local counters.

The API deliberately does not trust `X-Forwarded-For`. Through Nuxt, the network limit sees the bridge's shared address, while account limits still isolate normalized usernames/emails. Configure stricter per-client limits at the trusted public ingress, and restrict direct API access to the bridge/internal network. Do not enable Express `trust proxy` globally or pass user-supplied forwarding headers without an explicit trusted-proxy deployment configuration. Public HTTPS, secret storage/rotation, Resend domain verification, backups and the real production delivery smoke test remain operator deployment tasks.

Patched glob15 and minimatch11 are explicit dependency overrides while retaining the Nest11/TypeORM0.3 APIs. Their CommonJS `glob.sync`/`globSync` integrations are covered by the API build and real database tests. Reassess/remove the overrides when upstream releases adopt patched versions. A current npm audit reports no known API dependency vulnerabilities; this is a point-in-time check, not a substitute for ongoing updates.

### Hosted feature rollouts

Run change 007 and see [admin setup](../admin/README.md#feature-flags). Register each hosted flag in `src/app/modules/features/registry.ts` with a key, description and initial mode. Import `FeaturesModule` and call `await flags.requireEnabled(req.user.id, key)` before serving a gated operation. Keep account ownership checks in place.

- `GET /api/features` returns only the caller's effective booleans. Desktop returns an empty object without querying PostgreSQL.
- `GET /api/features/reflection-count` rechecks eligibility before counting the caller's reflections.
- `GET /api/admin/features` returns registered definitions and current settings. `PUT /api/admin/features/:key` atomically replaces the audience and tester list. Example body: `{"mode":"testers","testers":["reader"]}`. The supported modes are `off`, `testers` and `everyone`.

The server reads current membership on each request. An absent row uses the registered default. A disabled or unknown capability cannot grant access. The web client hides an unavailable preview independently of core workflows.
