# lockedIn web

Nuxt, Vue, Pinia, Tailwind and Nuxt i18n. Start with the [architecture guide](docs/architecture.md) for directory conventions, layer responsibilities, authentication and the screen migration plan.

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

Authentication and onboarding are connected: `/auth/login`, `/auth/register`, account-backed route guards, plan selection, sign-out and connection recovery. The map uses Vue Flow with automatic Dagre layout, reads real topics/connections and supports first-topic creation. Nodes grow with completed/saved session count; positions are calculated locally and never saved. Zoom, pan, fit-to-map, keyboard selection and a mobile-friendly topic list are available. Session workspaces are connected: start from a topic, pause/resume, autosave notes, park thoughts, finish and reflect. Session URLs identify the actual session and recover after refresh.

Topic management includes name/color editing, optional parent selection, directed connection creation/removal and permanent topic deletion with a typed-name confirmation. Dashed parent links organize topics; solid links represent independent directed connections. Removing a connection preserves topic history and parent links. Deleting a topic removes its sessions/reflections/dumps and connections, detaches surviving children, clears a deleted active-session snapshot and refreshes account totals. Failed writes preserve the form and do not optimistically remove data.

New accounts select a way of working once; `user.plan` determines completion across devices. No `lockedin_onboarded` browser flag is used. Existing `/auth` links redirect to login. There are no password-recovery, email-verification or persistent “remember me” controls because their backend flows are not implemented.

`npm run check` covers transport/cookie boundaries, authentication state and routing, onboarding failures/retries, translation syntax and concurrent request isolation. Browser verification uses an isolated embedded PostgreSQL API; no production data is needed. Deploy only after the separate dependency and authentication hardening work (including backend rate limiting and recovery) is complete.
