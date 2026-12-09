# lockedIn Admin

The admin UI lives in `apps/admin` and runs on Node.js 22. It uses the lockedIn API and the same account credentials as the main web app.

## Run with Docker Compose

After completing the [repository setup](../../README.md), run `docker compose up --build -d admin` from the repository root. Compose starts the admin service and its API dependencies. Open [the admin UI](http://127.0.0.1:3002). Set `ADMIN_PORT` in the root `.env` to change the published loopback port.

## Run directly with Node.js

1. Start the API. It listens on port 3001 by default.
2. Register the account you want to use. For a first administrator, follow the [administrator provisioning instructions](../api/README.md#provision-the-first-administrator).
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
