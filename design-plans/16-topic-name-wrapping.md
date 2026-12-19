# Keep long topic names inside their rows and dialogs

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local redesign and guide changes. Preserve uncommitted work. Paths below are relative to apps/web. Run checks from the repository root.

## Evidence chain

- Surface — History timeline, Progress ranking, map topic picker and delete confirmation.
- Problem — A synthetic name of 180 consecutive uppercase W characters expanded the content beyond its container. At 390px the History main area measured 3,366px across with 386px available. Progress measured 2,928px with 386px available. The topic list and delete dialogs measured 2,986px and 2,619px with 356px and 352px available respectively. At 1440px the Progress name continued behind the target panel.
- Design evidence — app/components/topics/TopicForm.vue permits names up to 200 characters. The user must see the full name to confirm deletion. The same name wrapped inside the session workspace.
- Owners — app/components/history/SessionCard.vue, app/pages/progress.vue, app/components/topics/TopicGraph.client.vue and the UiField label used by app/pages/map.vue.
- Uncertainty — The layouts use different grid and flex constraints. Verify all four independently after correcting text wrapping.

## Design decision

Let a long word break within the available width. Keep the entire name readable and preserve space for counts, durations, controls and adjacent panels.

## Reuse

Use `[overflow-wrap:anywhere]` as in app/components/topics/TopicDetails.vue. It permits breaks during intrinsic width calculation. Reuse the existing `min-w-0` and `minmax(0,1fr)` patterns. No new component is needed.

## Changes

1. In app/components/history/SessionCard.vue remove the h3's `break-words` override so it inherits the article's wrapping. Use `grid-cols-1` below md to constrain the implicit column. Preserve the existing md tracks and status badge. Check that notes and links stay within the row.
2. In app/pages/progress.vue remove `break-words` from the ranked topic link. Apply `max-w-full` to the link and put the label in a `min-w-0 [overflow-wrap:anywhere]` span so its flex item can shrink. Keep the duration intact. Verify the target panel stays unobstructed.
3. In app/components/topics/TopicGraph.client.vue give the list a base `grid-cols-1` alongside its existing two-column sm layout. Set each list item to `min-w-0`. Replace the name span's `break-words` with `[overflow-wrap:anywhere]`. Keep the count separate and nonshrinking.
4. In app/components/ui/UiField.vue change the label's wrapping from `break-words` to `[overflow-wrap:anywhere]`. In app/pages/map.vue verify the confirmation label, input and actions stay inside UiDialog. Preserve exact-name comparison, field IDs and validation.

## Scope

- Inherit — Other UiField labels can wrap unbroken strings. Check Settings, registration and topic editing for regressions.
- Verify — Both sidebar states, mobile sheet, list picker and the confirmation dialog before submission.
- Exclude — Topic limits, stored names, graph labels, intentional sidebar truncation, page-wide overflow hiding and destructive submissions.

## Validation

- Product — Use synthetic topics with a short name, a spaced phrase and 180 and 200 consecutive W characters. Compare the displayed names with their originals. Open deletion, inspect the prompt and cancel.
- Interface — At 320×568, 390×844, 844×390 and 1440×900 verify that main and open dialogs have scrollWidth no more than clientWidth plus 1px. Check either side of 640, 768 and 1280px. Ensure the last character, count, time and actions remain reachable without horizontal scrolling.
- System — Confirm the affected text computes to overflow-wrap anywhere and no clipping or ellipsis hides required text.
- Repository — Run `npm --prefix apps/web test -- tests/session-history.test.ts tests/progress.test.ts tests/topic-graph.test.ts tests/topic-management.test.ts` and `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser measurements separately.

## Stop conditions

Stop before widening the change if the remaining overflow comes from another component or if the fix would truncate the confirmation name or alter stored data.

## Design documentation

After acceptance and validation, no separate documentation change is required.
