# Keep map actions within reach on small screens

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — the /map view below xl after plans 07–08.
- Current presentation and owner — app/pages/map.vue stacks details after the graph below xl. app/components/topics/TopicGraph.client.vue places the list and instructions between the graph and details.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Show selected topic details in a bottom sheet. Use a floating add control on populated maps below lg. Retain the toolbar action between lg and xl.

## Reuse

Reuse app/components/topics/TopicDetails.vue and its close event. Use the existing form dialog for creation. Keep the sheet local to app/pages/map.vue because users must still interact with the graph and UiDialog locks the background.

## Changes

1. In app/pages/map.vue position one responsive details container above the bottom links. On selection show the topic header, close button and Start session. Expand to reveal the remaining details with an explicit toggle. Use a scrollable body for long content. Preserve the same component across breakpoints.
2. Support drag between compact and expanded states on a dedicated handle only. Keep the toggle operable without dragging. Clear selection only on explicit close. Restore focus to the invoking control when available. Keep edit and connection dialogs above the sheet.
3. Below lg move the existing Add topic action above the navigation, clear of Fit and the sheet. Keep a translated name. In app/components/topics/TopicGraph.client.vue account for the sheet's visible height in reveal. Keep list selection and touch panning available.

## Scope

Apply to the /map view below xl after plans 07–08. Verify the states below. Exclude a second topic renderer, gesture libraries and changes to selection persistence.

## Validation

- Product and interface — At 320×568, 390×844, landscape, 1024 and 1279 px open a deep link, expand, scroll, switch nodes, open the keyboard in edit, cancel and close. Check safe areas, long names, native scrolling and keyboard-only expansion. Resize across xl without losing selection.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/topic-graph.test.ts tests/topic-management.test.ts tests/session-workflow.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if dragging steals graph or page gestures, dialogs are obscured, or a compact sheet hides its primary action.

## Design documentation

After acceptance and validation — Record sheet states and gesture boundaries in README.md.
