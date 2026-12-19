# Give navigation and account controls predictable places

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — the default layout on /map, /history, /progress and /settings.
- Current presentation and owner — app/layouts/default.vue puts account controls above four links and a desktop topic list. Below lg the links wrap above the page. app/components/auth/AccountMenu.vue also serves onboarding.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Prototype a collapsible desktop sidebar and a compact mobile header with persistent bottom navigation. Keep navigation labels and the dark palette. Coordinate session isolation with plan 10.

## Reuse

Use BrandLogo, AuthAccountMenu and SessionsRecoveryBanner from app/layouts/default.vue. Keep bg-surface, border-border and bg-accent-soft text-accent for the active route. Use Inter for labels and JetBrains Mono for durations. Follow the native disclosure in app/components/sessions/MusicPlayer.vue.

## Changes

1. In app/layouts/default.vue define one ordered route list for Map, History and Progress. Render it once with responsive positioning. At lg retain the expanded w-60 sidebar, logo, collapse button, links, searchable topic list, then Settings and account at the bottom. Remove the motivational footer. Use consistent outline icons with text, retaining accessible names and focus labels when collapsed.
2. Keep collapse state local. Hide the list in the collapsed rail and provide an expand control. Filter topics.items by trimmed case-insensitive label without mutating selection or order. Show a clear search action and empty result. Keep topic query links intact.
3. Wrap AuthAccountMenu in a layout-owned disclosure with Settings reachable on mobile. Preserve verification, logout and errors. Keep onboarding's existing account presentation. Below lg use a compact brand/account header and three labeled bottom links. Reserve their height, honor the existing safe-area padding once and keep the recovery banner above page content.
4. Use one skip target and one account instance. Keep the main area min-w-0. Provide a map-only flexible content region with min-h-0 for plan 08. Group related controls using spacing and existing borders. Limit transitions to local hover and disclosure feedback and honor reduced motion.

## Scope

Apply to the default layout on /map, /history, /progress and /settings. Verify the states below. Exclude authentication changes, new icon dependencies and global palette changes.

## Validation

- Product and interface — At 320, 390, 1023, 1024 and 1440 px test long usernames, 100 topics, no matches, collapsed navigation, logout error and a paused banner. Reach every destination by keyboard. Last page actions must clear the bottom bar. Verify onboarding remains unchanged.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/auth-workflow.test.ts tests/auth-routing.test.ts tests/topic-management.test.ts tests/accessibility-palette.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if a route becomes unreachable, the account menu duplicates, or collapse loses the active topic. Keep the current shell until the prototype passes.

## Design documentation

After acceptance and validation — Record route placement and breakpoint behavior in README.md.
