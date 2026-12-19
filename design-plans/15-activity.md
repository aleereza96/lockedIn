# Gate the activity heatmap on complete daily data

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — a future activity section on /progress, independent of plan 12.
- Current presentation and owner — docs/progress.md defines totals for current topics. app/types/api/contracts.ts exposes session timestamps and focused seconds. docs/session-history.md describes paginated history. Neither a topic total nor a visible page proves daily totals.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Prototype a calendar of saved focus using clearly labeled sample data. Ship only after agreeing on day boundaries, scope and a complete date-range data source.

## Reuse

Follow app/pages/progress.vue for duration labels and empty states. Use clockText and existing accent tokens. Keep the calendar local to Progress because topic bars encode shares, not dates.

## Changes

1. Document proposed semantics for review in docs/progress.md after acceptance. Propose 12 calendar weeks ending this week, local start day, completed and saved sessions on current topics, summed netFocusSecs, future days blank. Confirm timezone and cross-midnight policy before data work.
2. Inspect app/repositories/sessions.repository.ts and the API for complete range coverage. Require explicit date bounds, timezone, account isolation and a way to distinguish missing data from zero. If absent, scope a separate aggregate endpoint and keep production UI unchanged.
3. After confirmation, type the response in app/types/api/contracts.ts and load it through the repository with account and request guards matching app/composables/progress/useProgressOverview.ts. Render a labeled week grid below the summary in app/pages/progress.vue. Use a visible legend and exact date and duration on focus or tap. Preserve existing totals if this section fails.

## Scope

Apply to a future activity section on /progress, independent of plan 12. Verify the states below. Exclude streaks, inference from partial history and production mock data.

## Validation

- Product and interface — Check daylight-saving boundaries, midnight, deleted topics, missing days, a zero day, future dates, a range exceeding 12 sessions and account switches. Reconcile totals against the same bounded records. Add range tests before release.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/progress.test.ts tests/session-history.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Block production work until semantics and complete data coverage are confirmed. Release the rest of Progress independently.

## Design documentation

After acceptance and validation — Record approved date semantics and coverage guarantees in docs/progress.md.
