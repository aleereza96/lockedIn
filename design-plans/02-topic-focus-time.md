# Show the same focus duration on the map and Progress

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 with local map edits. Preserve the working tree. Paths below are relative to apps/web.

## Evidence chain

- Surface — Selected topic on /map and the same topic on /progress.
- Problem — app/components/topics/TopicDetails.vue floors totalFocusSecs divided by 60. A 59-second total displays as “0 minutes” on the map and “00:59” in Progress.
- Design evidence — app/pages/progress.vue formats the same topic field with clockText. The progress.hint message in i18n/locales/en.json specifies MM:SS or H:MM:SS.
- Owner — The Focus time value in the TopicDetails definition list, rendered by app/pages/map.vue.
- Scope and affected surfaces — Every selected topic, including the first-session progress step.
- Uncertainty — Verify long totals in the narrow desktop details panel.

## Design decision

Display the full saved duration using the existing Progress clock format for every total, including zero.

## Reuse

Use clockText from app/utils/sessions/session.ts. Follow the per-topic duration in app/pages/progress.vue.

## Changes

1. In app/components/topics/TopicDetails.vue import `{ clockText }` from `../../utils/sessions/session`. Replace the value beside map.focusTime with `<dd>{{ clockText(topic.totalFocusSecs) }}</dd>`. Preserve the label, definition list, session count, date formatting and existing styles. Keep n for session counts.
2. Verify that selecting another topic updates the value immediately and that the raw seconds reach clockText unchanged.

## Scope

- Inherit — Topic details opened from the graph, topic list, sidebar or a Progress link.
- Verify — Compare the same saved data on both routes after refresh.
- Exclude — Onboarding duration labels, active timers, aggregate calculations, translations and changes to the shared formatter.

## Validation

- Product — Finish a session under one minute on a new topic. Compare its map total with Progress after both views refresh.
- Interface — Check these values at 390 and 1280 px. A topic with no sessions may appear only on the map.

| Seconds | Display |
| ---: | --- |
| 0 | 00:00 |
| 1 | 00:01 |
| 59 | 00:59 |
| 60 | 01:00 |
| 3599 | 59:59 |
| 3600 | 1:00:00 |
| 360001 | 100:00:01 |

- System — Confirm there is one shared formatter and no minute conversion in the focus row.
- Repository — From the repository root run `npm --prefix apps/web test -- tests/progress.test.ts tests/session-workflow.test.ts` and `npm --prefix apps/web run check`. Expect tests, lint and types to pass. Verify the rendered row separately.

## Stop conditions

Stop if the two routes use different units or aggregation periods, or if clockText no longer implements the documented formats.

## Design documentation

None required after acceptance and validation. The Progress format already exists.
