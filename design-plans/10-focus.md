# Keep timer and session actions together

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — /sessions/[sessionId] including notes, dump and reflection.
- Current presentation and owner — app/pages/sessions/[sessionId].vue uses the default sidebar, places the clock in the header and renders actions after NuxtPage and the optional music disclosure.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Use a dedicated workspace layout with a centered timer and adjacent controls for active sessions. Keep ended sessions readable with an explicit return path. Preserve plan 06.

## Reuse

Follow app/layouts/blank.vue for a minimal main region. Add app/layouts/focus.vue for session children because blank vertically centers forms and default includes application navigation. Reuse clockText, UiButton, SessionsMusicPlayer and the existing workspace provider.

## Changes

1. In app/layouts/focus.vue provide a full-height scrollable main and skip target without sidebar or mobile bottom links. Set layout to focus on app/pages/sessions/[sessionId].vue and retain its session ID key. Keep route guards, provider and child NuxtPage mounted through status changes.
2. Place Back to map and the wrapping topic title above the timer. Use mapDestination. Leaving must never call stop. Keep the current save-on-leave guard and ensure the recovery banner appears on return to the map.
3. Center elapsed time in font-mono tabular-nums, with target and running or paused state. Move Pause or Resume and Finish and reflect immediately below it before child content. Keep existing busy and recovered guards. Keep errors and draft recovery visible. Replace active controls with saved status on ended sessions.
4. Keep the session tabs and a centered writing column. In app/pages/sessions/[sessionId]/index.vue retain save status and textarea behavior. Keep the existing MusicPlayer disclosure collapsed initially and mounted once while active, after the editor. Preserve the privacy message. On short screens compact timer spacing so the editor can scroll into view.

## Scope

Apply to /sessions/[sessionId] including notes, dump and reflection. Verify the states below. Exclude timer logic, autosave policy, music providers and session lifecycle changes.

## Validation

- Product and interface — Test running, paused, long duration, recovered draft, failed sync, automatic save, reflection and missing session. In Notes and Brain dump ensure controls precede long content. Open music, switch tabs, return to map and re-enter. Verify active work continues and completed work has no active actions. Check landscape with the software keyboard.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/session-workflow.test.ts tests/session-notes.test.ts tests/first-session-guide.test.ts tests/auth-routing.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if a layout switch remounts the workspace, drops drafts, duplicates audio, or bypasses leave guards.

## Design documentation

After acceptance and validation — Record the focus layout and exit semantics in docs/architecture.md.
