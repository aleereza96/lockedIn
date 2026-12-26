# lockedIn desktop

Tauri runs a static build of the shared Nuxt app. Each package includes a native Node executable, NestJS and the matching SQLite addon. The renderer sends requests through a Tauri command. The child owns the bearer token and forwards requests to Nest on a random loopback port protected by a per-launch key. Closing the parent pipe shuts down Nest. The desktop build uses an in-memory cache and rotates the JWT signing key at launch, so sign in again after quitting.

## Supported build targets

| CI host | Architecture | Packages | Local build prerequisites |
| --- | --- | --- | --- |
| macOS 15 | Apple Silicon | .app and .dmg | Xcode Command Line Tools |
| Windows Server 2022 | x64 | Per-user NSIS .exe | MSVC C++ Build Tools, Windows SDK and WebView2 |
| Ubuntu 22.04 | x64 | .deb and .AppImage | WebKitGTK 4.1 and the packages in the workflow's Linux setup step |

Install rustup and Node 24.15.0 for desktop builds. Desktop CI reads [the same pin](.nvmrc). The native package embeds the Node executable used for the build. The desktop directory pins Rust in rust-toolchain.toml. Build on the target OS with Node and Rust matching the target CPU. Reinstall dependencies after switching Node versions or architectures. The build needs network access for downloads. A Linux AppImage downloaded from an Actions artifact may need `chmod +x` before launching.

## Build and test locally

For hosted web and API development the repository root pins Node 22.23.5. For the desktop pipeline, use Node 24.15.0 for all three installs so the bundled runtime and native SQLite addon share the same ABI. With nvm, start in the repository root and run

```sh
nvm install "$(cat apps/desktop/.nvmrc)"
npm ci --prefix apps/api
npm ci --prefix apps/web
cd apps/desktop
npm ci
npm test
npm run build
```

Find installers under `apps/desktop/src-tauri/target/release/bundle/`. For faster iteration, `npm run build -- --debug` writes to `target/debug/bundle/`. Use `npm run dev` to run a development build. Restart it to pick up changes to the staged API and static UI.

The smoke test creates a temporary database, registers an account, chooses a plan, creates a topic, starts, pauses, resumes and stops a session, checks activity and logs out. It restarts the backend, verifies the new process starts signed out, signs back in and checks the saved topic and session. To run against a packaged build, set both `LOCKEDIN_TEST_NODE` (the packaged lockedin-node executable) and `LOCKEDIN_TEST_RUNTIME` (the directory containing sidecar.cjs), then run `node smoke.mjs`. Relative paths resolve from apps/desktop.

## GitHub Actions rollout

1. Push the desktop branch to start the [Desktop workflow](../../.github/workflows/desktop.yml). It also runs on pull requests and pushes to main. Manual dispatch is available once the workflow is on the default branch.
2. Check each native job independently. Each runs the API tests and web checks, builds release packages and tests packaged Node and SQLite. Linux also builds the ordinary SSR web deployment. macOS verifies the disk image and exercises the app. Windows installs NSIS silently. Linux extracts and tests both formats.
3. Download the artifacts from the successful jobs within 14 days. Before distribution, open each app on a clean machine, register offline, complete a session, quit, reopen and confirm history. The automated tests exercise the packaged backend without driving the graphical window.
4. To publish, update the desktop Cargo.toml version and Cargo.lock, commit the changes, then push a matching tag (for example, `git tag v0.2.0` followed by `git push origin v0.2.0`). The tag starts its own three-platform build. Branch pushes, pull requests and manual dispatches never publish.

Only the release job has write permission. After all three tag builds pass, it verifies the tag matches the app version, checks all four installer formats, and publishes the installers and SHA256SUMS to GitHub Releases. Release assets are independent of the 14-day Actions artifacts. The builds are unsigned and macOS notarization is not configured.

## Local accounts and data

Register a local account and select a plan. Desktop operation needs no Docker services. Accounts and data are independent of the web deployment. There is no sync, email verification or password reset service. Quit the app before backing up the unencrypted database.

| Platform | Default SQLite location |
| --- | --- |
| macOS | `~/Library/Application Support/dev.lockedin.desktop/lockedIn.db` |
| Windows | `%APPDATA%\dev.lockedin.desktop\lockedIn.db` |
| Linux | `$XDG_DATA_HOME/dev.lockedin.desktop/lockedIn.db` (usually `~/.local/share/dev.lockedin.desktop/lockedIn.db`) |

## Back up and restore local work

The database contains all local accounts and their work on this computer. Anyone who can read the files can read the notes. Keep your device account private and store backups on encrypted storage. Using the same email on the web does not link accounts or create a backup. Markdown downloads preserve individual notes and links, but omit account and session history.

1. Save any open draft, quit the app completely and wait for its background process to exit. Closing a window may leave the app running.
2. Copy the entire folder containing `lockedIn.db` from the table above to a new dated backup folder. Include any SQLite companion files. Keep the files from each backup together.
3. To restore, quit the app and move the current data folder aside intact. Copy the backup into the original location so `lockedIn.db` is directly inside `dev.lockedin.desktop`. Use the same app version for the first restore. Never merge database files from separate copies.
4. Open the app, sign in with the local credentials from the backup and check session history, notes, bookmarks and links. If anything is missing, quit, move the restored folder aside and put the original folder back. Keep both copies until you have verified the result.

The [smoke test](smoke.mjs) rehearses this with synthetic accounts and a separate restore directory. A test-only preload rejects outbound TCP while allowing the local bridge. This covers the backend. Also exercise the graphical app on an offline device before distribution.

## Schema changes

Append numbered migration files in `migrations/` and register each migration in the ordered list in `migrations/index.cjs`. The sidecar uses SQLite user_version and an immediate transaction. Maintain the PostgreSQL Liquibase changelog separately. The normal web build uses SSR, the Nuxt cookie proxy, PostgreSQL and Redis. The desktop scripts scope LOCKEDIN_DESKTOP to their child processes.
