# intenti desktop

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

The smoke test creates a temporary database, registers an account, chooses a plan, creates a topic, starts, pauses, resumes and stops a session, checks activity and logs out. It restarts the backend, verifies the new process starts signed out, signs back in and checks the saved topic and session. To run against a packaged build, set both `LOCKEDIN_TEST_NODE` (the packaged intenti-node executable) and `LOCKEDIN_TEST_RUNTIME` (the directory containing sidecar.cjs), then run `node smoke.mjs`. Relative paths resolve from apps/desktop.

## Offline installer check

Use a fresh OS profile or disposable machine. The previous lockedIn build shares the same data directory and identifier. Quit any other builds, verify the installer checksum and launch the installed copy by its full path.

1. With external networking blocked and loopback available, create a local account and topic. Complete a session with a distinctive note, add a source link and bookmark a standalone note.
2. Quit the whole app and reopen it. Expect a sign-in prompt. Use the same local account and check the topic, session, note text, source and bookmark.
3. In Library, open the session note and choose **Download Markdown** twice. Open both files outside intenti. Check the title, Unicode text and source URL. The second file should have a numbered suffix and leave the first intact.
4. Record the installer hash, platform, version, network restrictions and results in the release checklist. Keep the candidate sign-off separate from local build rehearsals.

## Private beta packaging

The [Desktop workflow](../../.github/workflows/desktop.yml) runs on main, desktop branch pushes, pull requests, manual dispatch and matching version tags. It builds all three native targets. Windows uses the current-user NSIS installer. Linux tests both extracted packages. macOS verifies the DMG, copies the app from the mounted image into a temporary directory, ejects the image and checks the installed version. Each platform runs the native Markdown export test. The automated checks run the packaged backend, so test each graphical application on a clean device as well.

1. Run `node apps/desktop/release.mjs` from the repository root to check versions, the desktop identifier and the shared icon. Keep the root, API, web and desktop npm manifests and lockfiles, Cargo package and lockfile, API version default and Compose version aligned.
2. Check the jobs for the exact candidate commit. Download the **intenti-beta-downloads** Actions artifact within 14 days. It contains four installers and `SHA256SUMS`. Verify the extracted files from that directory with `shasum -a 256 -c SHA256SUMS` on macOS or `sha256sum --check SHA256SUMS` on Linux. On Windows compare `Get-FileHash -Algorithm SHA256 .\intenti-0.5.0-windows-x64.exe` with the matching entry.
3. Check the app name, icon, version and data retention on each platform. Record installer hashes and results in the [beta checklist](../../V0.5_CHECKLIST.md). These packages are unsigned and the macOS build is not notarized.
4. Only a matching version tag such as `v0.5.0` triggers the draft prerelease job. The job verifies draft status and attachment sizes. Branch builds never publish releases. A draft is for maintainer review. It is not a tester download page.
5. Distribute approved installers through an access-controlled destination. A prerelease label alone does not restrict downloads. Actions artifact visibility follows repository permissions. Leave `NUXT_PUBLIC_DESKTOP_RELEASE` empty until the intended recipients can reach the verified HTTPS download page. Never place credentials or private tokens in this public setting.

## Upgrading from lockedIn

Quit the old app and [back up the entire data folder](#back-up-and-restore-local-work) first. Install intenti and sign in with the existing local credentials. The name of the executable and launcher changed. The app identifier `dev.lockedin.desktop` and database filename `lockedIn.db` stay the same. Existing users do not need to move files or create accounts. The new runtime upgrades the database in place.

If both apps appear in the launcher, use only intenti. Do not run both against the same profile. To go back, quit intenti and restore a pre-upgrade backup before opening the older version. When removing an old installation, preserve its user data.

The hosted session cookie, browser draft storage keys, database configuration and internal desktop bridge identifiers also retain their previous names so the rebrand does not invalidate stored state. Check the configured sender display name in `AUTH_MAIL_FROM` before sending invitations.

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
