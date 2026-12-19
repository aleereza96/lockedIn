# Make saved focus and next targets easy to compare

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — /progress after the shell update.
- Current presentation and owner — app/pages/progress.vue already renders metrics, a target panel and topic bars. docs/progress.md defines weighted totals and optional suggestions.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Keep four totals together. Place ranked topics in a broad column and the next target alongside it at xl. Stack on narrow screens.

## Reuse

Reuse useProgressOverview, existing metric labels, font-mono durations, bg-accent bars and the current topic links.

## Changes

1. In app/pages/progress.vue retain the summary above the detail grid. Use a single divided metric group with one, two and four columns as space permits. Keep long durations visible.
2. Place focus by topic first in reading order, then next target. Use minmax(0,1fr) for the topic column. Keep numeric durations, relative bar widths, reason text, settings and history links. Preserve loading, retry and last complete results.

## Scope

Apply to /progress after the shell update. Verify the states below. Exclude target acceptance, new calculations and the separately gated heatmap.

## Validation

- Product and interface — Compare weighted totals with unequal session counts. Test zero focus, manual targets, long names, unavailable suggestions, refresh failure and a topic link back to the map.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/progress.test.ts tests/translations.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if any value changes for identical input or partial data replaces a complete overview.

## Design documentation

After acceptance and validation — Record panel order in docs/progress.md.
