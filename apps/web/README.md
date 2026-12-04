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

The current pages remain prototypes. The shared architecture is ready for connecting screens individually; sample data, large scoped styles and hardcoded page text are migrated with each screen.
