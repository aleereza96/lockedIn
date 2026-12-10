# lockedIn web

Nuxt, Vue, Pinia, Tailwind and Nuxt i18n. Start with the [architecture guide](docs/architecture.md) for directory conventions, layer responsibilities, authentication and the screen migration plan.

Use Node.js 22.23.5 from the root `.nvmrc` (or another version in package.json's supported engine range).

```sh
npm ci
npm run dev
```

The development server runs on `http://localhost:3000`. Requests go through the same-origin `/api` bridge to `NUXT_API_BASE` (default `http://localhost:3001`). Use `NUXT_API_BASE` for the upstream backend, not a public token or browser-exposed backend URL.

```sh
npm run check
npm run build
npm run preview
```

## Install and test the PWA

The service worker registers in the production build on HTTPS or loopback. Use the preview on localhost to test in desktop Chrome. For a phone, serve the production build on an HTTPS URL with the same-origin `/api` bridge. On Android Chrome, use the browser’s install menu. On iPhone Safari, use Share → Add to Home Screen.

Open lockedIn once while connected, then disconnect and reload to check the offline screen. Reconnect and tap **Try again** to return to the same URL. The worker caches only the offline screen. Account data and session writes require a connection. Bump the offline cache version in `public/sw.js` when changing the offline screen.

## App features

Authentication and onboarding are connected: `/auth/login`, `/auth/register`, account-backed route guards, plan selection, sign-out and connection recovery. The map uses Vue Flow with automatic Dagre layout, reads real topics/connections and supports first-topic creation. Nodes grow with completed/saved session count; positions are calculated locally and never saved. Zoom, pan, fit-to-map, keyboard selection and a mobile-friendly topic list are available. Session workspaces are connected: start from a topic, pause/resume, autosave notes, park thoughts, finish and reflect. Session URLs identify the actual session and recover after refresh.

Topic management includes name/color editing, optional parent selection, directed connection creation/removal and permanent topic deletion with a typed-name confirmation. Dashed parent links organize topics; solid links represent independent directed connections. Removing a connection preserves topic history and parent links. Deleting a topic removes its sessions/reflections/dumps and connections, detaches surviving children, clears a deleted active-session snapshot and refreshes account totals. Failed writes preserve the form and do not optimistically remove data.

New accounts select a way of working once; `user.plan` determines completion across devices. No `lockedin_onboarded` browser flag is used. Existing `/auth` links redirect to login. Password recovery and email verification use explicit email-link flows; configure the API mail provider before deployment. There is no persistent “remember me” option.

`npm run check` covers transport/cookie boundaries, authentication state and routing, onboarding failures/retries, translation syntax and concurrent request isolation. Browser verification uses an isolated embedded PostgreSQL API; no production data is needed. History, profile/progression settings and the progress overview are available from main navigation. Before deployment, apply the latest Liquibase changes, configure mail delivery and trusted ingress limits, and run a real delivery smoke test. See the API README for deployment requirements.
