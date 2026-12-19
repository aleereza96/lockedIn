# Keep history labels in the history translation namespace

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus local edits to i18n/locales/en.json. Preserve those edits. Paths below are relative to apps/web.

## Evidence chain

- Surface — /history during loading, error, empty history and active session states.
- Problem — Four labels owned by the history page and session card resolve through common or session keys.
- Design evidence — docs/session-history.md assigns visible history text to the history namespace.
- Owners — app/pages/history.vue, app/components/history/SessionCard.vue and i18n/locales/en.json.
- Scope and affected surfaces — History-owned static labels only. The English wording stays identical.
- Uncertainty — No visual difference is expected. Verify key ownership in source as well as rendered text.

## Design decision

Give the four labels history keys. Retain the original shared messages for other consumers.

## Reuse

Follow history.notes in app/components/history/SessionCard.vue and history.refresh in app/pages/history.vue. Keep the existing t and $t calls.

## Changes

1. Add the four new entries under the top-level history object in i18n/locales/en.json. Use the exact punctuation below.
2. Replace only the indicated translation keys in the two Vue files. Preserve conditions, event handlers, destinations and pending states.

| File and state | Existing key | New key | English |
| --- | --- | --- | --- |
| app/pages/history.vue, failed load | common.retry | history.retry | Try again |
| app/pages/history.vue, loading | common.loading | history.loading | Loading… |
| app/pages/history.vue, empty without search | session.backMap | history.backMap | Back to map |
| app/components/history/SessionCard.vue, active or paused | session.recovery.return | history.returnToSession | Return to session |

3. Verify the last row changes only the active branch. Ended sessions retain history.notes.

## Scope

- Inherit — History cards across search results and pages.
- Verify — Shared labels still resolve on other routes.
- Exclude — Navigation, global recovery banner, API error messages, user content, styles and session status logic.

## Validation

- Product — Verify retry refreshes the list, the empty link opens /map and active or paused cards return to their session. Ended cards show “Open notes.”
- Interface — At 390 and 1280 px check loading, failed load, empty history, empty search and mixed results. Confirm unchanged wording and no raw translation keys. Empty search keeps its own guidance.
- System — Review both files for the four former lookups and confirm all four replacements resolve under history. The translation compiler test checks syntax only.
- Repository — From the repository root run `npm --prefix apps/web test -- tests/translations.test.ts tests/session-history.test.ts` and `npm --prefix apps/web run check`. Expect tests, lint and types to pass.

## Stop conditions

Stop if the documented namespace rule has changed or an intended key already exists with another meaning.

## Design documentation

None required after acceptance and validation. The rule is already recorded in docs/session-history.md.
