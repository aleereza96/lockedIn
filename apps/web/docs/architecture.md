# Frontend architecture

Authentication, plan onboarding, topic management, the map, session workspace, history, settings and progress overview use this architecture. Session notes, brain dumps and reflections are connected to the backend through feature composables. Global middleware restores identity once, protects application routes and requires a server-backed plan selection before entry. It does not start a focus session automatically.

## Dependency direction

```text
page / feature component
  -> feature composable (workflow)
     -> namespaced API composable -> repository -> API client -> /api
     -> namespaced Pinia store (shared state)
```

- Pages read route parameters and compose a screen. Components render props, collect input and emit actions.
- Feature composables coordinate requests, shared state and invalidation. Call them in setup; do not capture Nuxt context after an await.
- API composables expose a repository namespace, without duplicating endpoint implementations.
- Repositories define endpoint paths, request/response types and model mappings. They never navigate or mutate a store.
- The API client unwraps envelopes, normalizes errors, supports cancellation and disables automatic retries. Mutation retries need an explicit endpoint-specific idempotency decision.
- Stores own serializable shared state and synchronous state changes. They do not import repositories or make requests. Keep form inputs and modal state local unless another screen must share them.

## Directories and naming

| Directory | Convention |
| --- | --- |
| `app/components/ui` | Small Tailwind primitives (`UiButton`, `UiField`, `UiAlert`); receive translated text through props/slots |
| `app/components/{auth,topics,sessions,reflections,dumps,layout}` | Components grouped by function; add other feature folders when needed |
| `app/composables/api` | `useApi`, `useAuthApi`, `useTopicsApi`, etc. |
| `app/composables/{auth,topics,sessions}` | Feature workflows, separate from endpoint access |
| `app/stores` | Pinia namespaces: auth, topics, sessions, preferences |
| `app/repositories` | One factory per public API resource, assembled per Nuxt request |
| `app/types/api` | Wire contracts matching the backend |
| `app/types/domain` | Frontend models; currently aliases where no mapping is needed |
| `app/utils` | Pure helpers, including API normalization and session time calculation |
| `app/middleware` | Global authentication/onboarding gate; guest pages declare `guestOnly` |
| `i18n/locales` | Namespaced translation messages; English is the initial locale |

Use explicit imports for nested composables and stores instead of relying on recursive auto-import magic. Nuxt prefixes component names by folder; `ui/UiButton.vue` resolves as `UiButton`.

## Authentication and request isolation

The Nuxt `/api` bridge exchanges login/register responses for a host-only HttpOnly, SameSite=Lax session cookie. It strips bearer tokens from browser responses and injects the cookie token into upstream requests. Requests use no-store responses; client cookies and arbitrary authorization headers are not passed upstream. Cross-origin mutations are rejected. HTTPS requests receive Secure cookies; production must serve HTTPS and preserve correct proxy scheme/origin information.

The Nuxt API plugin creates a client and repository collection per app/request, using request-aware fetch during SSR. Do not create module-level user state, stores or authenticated repository singletons. Browser storage must not hold bearer tokens. There is no refresh-token endpoint: a 401 expires the local authentication state; reauthentication is a screen-flow decision. Cookie lifetime currently follows the browser session while backend token expiry remains authoritative.

The per-app authentication runtime deduplicates identity restoration without serializing promises into Pinia. Authentication changes are serialized; competing route transitions are blocked until they finish. `user.plan === null` requires onboarding; saving a plan is followed by a forced identity refresh. Connection failures preserve known identity and offer retry instead of pretending the user signed out. A known user's 401 clears account-scoped state and sends them to login with a validated local return destination; a first-time visitor's expected 401 does not display an expiry warning. Requests use bounded timeouts and no automatic mutation retries.

Call login/register/logout from the browser: an internal SSR login response does not automatically forward its Set-Cookie header to the outer page response. SSR may restore an existing identity using `me`.

## Types, errors and data freshness

Strict TypeScript and the no-explicit-any lint rule cover application code. Dates remain ISO strings in wire contracts and Pinia state to preserve SSR serialization. Repository types do not prove that a remote response is valid: the transport validates envelopes and critical authentication boundaries, and feature-specific runtime validators can be added as screens are connected.

Translate normalized error kinds; do not display raw exception messages by default. Field messages need an intentional mapping to translated validation messages. Cancellation is not a user-visible error. Do not retry start/stop/reflection mutations automatically.

The active session has one store snapshot. Derive the visible clock from the backend's net focus time and the time since that snapshot was observed, never from independently accumulated interval ticks. Pause/resume/stop responses replace the snapshot. Refresh after reconnect or visibility changes; the mounted workspace also reconciles every 15 seconds. No polling starts simply by importing a composable.

Use loaded flags and explicit invalidation instead of treating empty arrays as unloaded. Reset account-scoped stores on identity changes and logout. Guard late responses against replacing newer account/session state. User preferences returned by the backend are distinct from local presentation preferences such as locale.

## Styling and localization

Tailwind is the styling system; no component framework is installed. Shared color, spacing, typography and radius tokens live in `app/assets/css/main.css`. Prefer reusable components over copied utility strings. Use custom CSS only for behavior that utilities do not express cleanly, and keep it small. Existing prototype styles will be migrated when each screen is redesigned.

New template text, aria labels, form errors and empty states must use i18n keys grouped by feature. Keep user-generated content unchanged. Format dates/numbers/plurals with locale-aware helpers, and never build sentences by concatenating translated fragments. Translation syntax is compiled in tests, including literal escapes for special message-format characters. The initial locale is English without URL prefixes; adding languages, RTL layout and a language selector are later product decisions.

## Verification

Run `npm run check` from `apps/web` for lint, strict type checking and focused unit tests. Run `npm run build` for production integration. Tests cover behavior at the API boundary, state isolation and clock derivation; add browser workflow tests as real screens replace prototypes. ESLint prevents direct transport/repository imports in screens and stores.

## Next stage

Authentication/onboarding, topic management and the map are implemented. The map has automatic layout, session-weighted nodes, zoom/pan, fit-to-map and keyboard/list selection, along with topic editing/deletion and parent/connection management. Session notes, dumps, reflections and session-start progression suggestions are implemented. History, profile/progression settings and a progress overview are also implemented. Before wiring a screen, agree its loading/empty/error states, keyboard behavior, mobile layout, route contract and refresh recovery. Session routes identify a session; legacy topic-only routes redirect to topic selection. Profile details are editable in Settings; Business duration is entered at session start. Password recovery, email verification and backend authentication throttling are implemented; deployment requires mail configuration and a delivery smoke test.

## Topic graph

`components/topics/TopicGraph.client.vue` contains the Vue Flow renderer and its scoped instance. The domain store and repositories remain independent of the graph library. `utils/topics/graph.ts` is the pure adapter: stable ID ordering, invalid-endpoint filtering, Dagre directed layout and packing of disconnected groups. Layout reserves the full size of each circle and its label. Directed connections may contain cycles. Parent links are generated from `Topic.parentId` and rendered as dashed arrows using separate handles; solid directed connections come from actual edge records. A parent and connection can share endpoints without sharing an API identity or removal action.

Circle diameter is `min(200, round(80 + 12 * sqrt(sessionCount)))` pixels before viewport zoom. The metric is the backend's completed/saved session count, not total duration, goal completion, or selection. Empty topics remain visible and selectable; growth is sublinear and capped so frequent topics cannot dominate the whole canvas. Selection uses a separate highlight and does not alter size. The exact count remains available even after reaching the size cap.

All geometry is ephemeral: no coordinates are stored in Pinia, browser storage, the API or the database. Nodes cannot be manually dragged, resized, deleted or reconnected through the renderer. Layout updates when topic dimensions or topology change; selection alone preserves zoom and pans only when needed to reveal a topic. Node buttons support keyboard selection and reveal off-screen focused topics. The list view provides an alternative to navigating the canvas.

Custom appearance uses Tailwind. The single global `@xyflow/vue/base.css` import supplies required positioning/interaction rules in the `xyflow` CSS layer, below Tailwind components/utilities; no third-party visual theme is loaded. Tests cover size growth/capping, non-overlap with mixed sizes, disconnected groups, cycles, deterministic reloads, missing endpoints and domain-model isolation. Browser checks also verify new-topic reflow and growth after a real API session is recorded against the isolated embedded PostgreSQL fixture.

## Topic management

`useTopicMap` owns paginated reads and serialized map mutations through the existing repository namespaces. Writes invalidate older reads before and after their commit; failed writes leave records unchanged. Account generation guards prevent late results entering another user's state. Dialogs capture their target record at opening, so a change in underlying selection cannot redirect an operation to a different topic. The backend remains authoritative for ownership, hierarchy cycles and connection uniqueness; the frontend also excludes descendants/self as parent choices and prevents duplicate ordered connections.

`TopicForm`, `ConnectionForm` and `TopicDetails` render the workflows; they do not call repositories. All new text and error states use i18n. `UiDialog` uses native modal dialogs for background inertness, keyboard behavior and focus restoration. Pending operations prevent accidental dismissal/navigation, while sign-out/session-expiry navigation remains allowed.

Topic deletion requires typing its captured name and explicitly explains permanent removal of all associated sessions (including an active session), reflections, dumps and connections. The frontend reconciles backend cascades only after success: direct children become top-level, affected edges disappear, the deleted active-session snapshot is cleared, stale selection is removed and account totals refresh. A failed totals refresh is a separate nonblocking warning, not a false deletion failure. Already-missing delete targets are treated as removed so a retry after an uncertain response is safe. Connection removal does not alter hierarchy or study history.


## Session workspace

`/sessions/:sessionId` provides one mounted workspace to notes, dump and reflection child routes. `useSessionWorkspace` owns lifecycle changes, reconciled server timing and serialized note writes; child composables use its typed injection contract. Finishing includes the latest notes, invalidates topic totals and opens reflection. An already-ended session cannot accept new notes: any remaining local draft stays visible for copying. Reaching the target does not stop the clock. Pauses exclude focused time and the backend automatically saves after 30 paused minutes.

`useSessionStart` checks for an existing active session before starting. Growth plans keep the current target unless the user accepts an eligible suggestion; Business requires a whole-minute duration from 1 to 1440. A lost start response triggers active-session discovery rather than an automatic second POST. The map banner links back to an active or paused session.

Notes autosave after 800ms; concurrent edits survive an earlier response. Drafts are scoped to account/session in tab-local sessionStorage and cleared on sign-out or authentication expiry. On refresh, differing notes/reflections require an explicit restore/discard choice. Storage failures show a warning for notes. Generation and request guards reject obsolete account/read responses. Mutations are never retried automatically. Reflection submission requires a successful initial lookup and at least 11 trimmed characters; a conflict requires reloading before retry. Optional ratings omit unset values because the backend rejects null.

Brain dumps display only saved thoughts; trashed content remains hidden. An unsent dump stays in this tab, submission failures preserve it, and permanent removal of a saved thought requires confirmation. Music is optional and loads only after an explicit action, using validated HTTPS YouTube or SoundCloud URLs; the player survives child-route navigation. All styling uses Tailwind and all interface text uses i18n.

Verification includes note-response races, account isolation, start-response recovery, route/target validation and music-source validation. An isolated real API/browser check covers start, note persistence through refresh, frozen paused time, saved/trashed dumps, resume, finish, reflection and updated map totals. History provides recovery links for older ended sessions, including those saved after an expired pause.


## Remaining screens and launch configuration

The follow-up screens are described in [session history](session-history.md), [settings](settings.md), [progress](progress.md), and [accessibility](accessibility.md). Main navigation exposes all three screens and a keyboard skip link. Target suggestions remain opt-in at session start. No graph coordinates or sensitive profile drafts are persisted locally.

The four exact public account-recovery routes bypass the protected-route guard so email links work for signed-out and signed-in visitors. Action secrets arrive in fragments, are scrubbed from history and consumed only after explicit submission. The backend stores hashes, expires and consumes links once, limits authentication attempts across instances, and revokes prior JWTs after password reset. See the API README for migration005, mail-provider and trusted-ingress deployment requirements. Do not treat a passing local mail mock as proof of real email delivery.
