# lockedIn for macOS

The Tauri window runs a static build of the shared Nuxt app. Tauri starts one bundled Node process running NestJS. The renderer sends API requests through a Tauri command. The child owns the bearer token and forwards requests to Nest on a random loopback port protected by a per-launch key. Closing the parent pipe shuts down Nest. The desktop build uses an in-memory cache and rotates the JWT signing key at launch, so sign in again after quitting.

## Build and run

Use macOS with Xcode Command Line Tools, rustup and a supported Node version (22.22.3+ on the 22 line or 24.15+ on the 24 line). Build on the target architecture with the same Node version used to install the SQLite addon. From the repository root run

```sh
npm ci --prefix apps/api
npm ci --prefix apps/web
cd apps/desktop
npm ci
npm test
npm run build -- --debug
open src-tauri/target/debug/bundle/macos/lockedIn.app
```

Use `npm run build` for a release bundle under `src-tauri/target/release/bundle/macos`. The build stages the current Node executable, production API dependencies, SQLite addon, migrations and generated UI. Network access is needed for dependency installation. Signing and notarization for distribution are not configured.

## Local accounts and data

Register a local account and select a plan. The desktop app needs no running Docker services. Local accounts and data are independent of the web deployment. There is no sync, email verification or password reset service. The SQLite file is unencrypted at `~/Library/Application Support/dev.lockedin.desktop/lockedIn.db`. Quit the app before backing it up.

Append numbered migration files in `migrations/` and add each filename to the ordered list in `sidecar.cjs`. The sidecar uses SQLite user_version and an immediate transaction. Keep the PostgreSQL Liquibase changelog up to date separately. The normal web build uses SSR, the Nuxt cookie proxy, PostgreSQL and Redis. The desktop scripts scope LOCKEDIN_DESKTOP to their child processes.

The smoke test uses a disposable database and covers signup, plan selection, a topic, a start/pause/resume/stop cycle, activity, logout, restart, login and history. To exercise the packaged backend after a debug build run

```sh
LOCKEDIN_TEST_RUNTIME=./src-tauri/target/debug/bundle/macos/lockedIn.app/Contents/Resources/runtime/ node smoke.mjs
```
