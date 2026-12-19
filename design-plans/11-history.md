# Group history into a compact timeline

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — /history after the shell update.
- Current presentation and owner — app/pages/history.vue renders a card per item. app/components/history/SessionCard.vue formats startedAt. docs/session-history.md specifies newest first, 12 per page and server search.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Group the current page by local start date with one heading per day. Keep server ordering and pagination.

## Reuse

Reuse useSessionHistory, SessionCard, Intl.DateTimeFormat with the current locale, clockText and history.* messages.

## Changes

1. In app/pages/history.vue group adjacent items by local calendar year, month and day. Use locale-formatted headings and preserve IDs. Repeat the heading on a new page if a day spans pages. Do not fetch extra records.
2. In app/components/history/SessionCard.vue use time-only labels under the heading, retaining the full datetime attribute. Replace individual outer cards with divided rows. Align topic, time, badge, focus and target on desktop. Stack metrics and wrap links on mobile. Preserve notes, all statuses and reflection rules.

## Scope

Apply to /history after the shell update. Verify the states below. Exclude filter changes and client reordering.

## Validation

- Product and interface — Check two days separated by midnight, a page boundary, paused and automatically saved sessions, unavailable labels, searches and retry. Each session appears once per loaded page and every prior link remains available.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/session-history.test.ts tests/translations.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if grouping requires all pages or changes the displayed timezone.

## Design documentation

After acceptance and validation — Record local-day grouping in docs/session-history.md.
