# lockedIn Admin

The admin UI lives in `apps/admin` and runs on Node.js 22. It uses the lockedIn API and the same account credentials as the main web app.

## Run with Docker Compose

After completing the [repository setup](../../README.md), run `docker compose up --build -d admin` from the repository root. Compose starts the admin service and its API dependencies. Open [the admin UI](http://127.0.0.1:3002). Set `ADMIN_PORT` in the root `.env` to change the published loopback port.

## Run directly with Node.js

1. Start the API. It listens on port 3001 by default.
2. Use an existing account. For a first administrator, follow the [private beta setup](#private-beta).
3. Run the admin server from the repository root.

   ```sh
   npm run dev:admin
   ```

4. Open [the local admin UI](http://127.0.0.1:3002) and sign in with that account.

The server binds to `127.0.0.1:3002` and proxies requests under `/api/` to `http://127.0.0.1:3001/api`. Set `ADMIN_PORT` for a different UI port or `ADMIN_API_URL` to point at another API, including its configured prefix. `ADMIN_HOST` controls the listening address.

## What you can manage

- **Users** searches accounts and shows plan and session totals. Profile details and current role assignments require their own read permissions. Role changes require the assignment permission.
- **Access** lists roles and permission definitions.
- **Plans** manages focus durations and progression settings. The API prevents deletion of plans that users have selected.
- **Topics** manages user-owned topics. The delete confirmation describes the linked records that will be removed.

The panel uses the API's permission list to show available sections and actions. The API still authorizes each request. Sign in again after your permissions change or after reloading the page. The local server listens on loopback by default.

## Verify

Run the server integration tests from the repository root. They use a temporary local API and a random port.

```sh
node --test apps/admin/server.test.mjs
```

## Feature flags

Apply Liquibase change 007 before deploying the updated API. Existing administrators can refresh the permission catalog by rerunning [administrator provisioning](../api/README.md#provision-the-first-administrator) for an existing administrator and signing in again. The screen requires `admin.features.read`. Saving also requires `admin.features.update`.

1. Open **Feature flags** and choose the audience for `progress.reflection-count`. The initial setting is **Off for everyone**.
2. For **Selected testers**, enter up to 100 existing hosted usernames separated by commas or newlines. The API resolves names to account IDs. An unknown username rejects the entire change.
3. Save and reopen Progress as a tester. The count appears beneath Sessions saved. Other accounts see the normal page. **Everyone** enables the preview for all signed-in hosted accounts.
4. Switch back to **Off for everyone** and save to stop access on the next request. Leave the tester list in the form to restore it later. Already rendered pages refresh when reopened.

The desktop app uses no hosted rollout settings. This feature does not assign subscription entitlements or change focus plans.

## Private beta

1. Apply the hosted database migrations through 009. The rollback for 009 deletes beta requests, invitation state and feedback. Back up before downgrading.
2. Docker Compose and hosted production default to invitation-only registration. On a fresh installation without an account, bootstrap **only on an isolated machine without public ingress**. Keep web, API and admin bound to loopback, set `PRIVATE_BETA=false`, start the stack and register the first administrator at `/auth/register`. Restore `PRIVATE_BETA=true` and recreate the API before exposing the service. Host development without Compose uses open registration unless explicitly enabled.
3. Run [administrator provisioning](../api/README.md#provision-the-first-administrator) for the existing operator account, including after upgrading an existing installation. Sign in again. The inbox requires `admin.beta.read`. Sending invitations also requires `admin.beta.invite`.
4. Configure `RESEND_API_KEY`, `AUTH_MAIL_FROM` and the HTTPS web origin in `AUTH_PUBLIC_WEB_URL`. Keep the API key server-side. Optionally set `NUXT_PUBLIC_DESKTOP_RELEASE` on the web service to a public HTTPS release page with verified installer links and checksums. Until configured, the platform section directs visitors to the beta form.
5. In **Private beta → Requests**, check the recipient before confirming **Send invitation**. A resend invalidates the previous code after successful delivery to the email provider. The code is single-use, bound to the submitted address and expires in seven days. The recipient enters it at `/auth/register`. Check **Joined** after registration. A failed delivery does not replace a previous valid code.
6. Check **Private beta → Feedback** for visitor messages. Requests and feedback are stored in PostgreSQL until removed by an operator. Restrict access to reviewers and agree on retention before collecting real submissions.

Before launch, submit a synthetic request twice and verify a single row. Check that an uninvited hosted signup fails, send to a controlled inbox, complete registration and verify a second use fails. Check the FAQ, phone installation guide, download destination and feedback delivery on the deployed origin.
