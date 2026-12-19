# Organize settings into compact independent sections

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — /settings after the shell update.
- Current presentation and owner — app/pages/settings.vue uses separate profile and progression forms. docs/settings.md requires independent saves, retries and reset behavior.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Keep one readable column with Profile and Target progression sections. Align related fields and keep each form's actions next to its status.

## Reuse

Reuse UiField, UiInput, UiButton, UiDialog and the existing sm:grid-cols-2 name row.

## Changes

1. In app/pages/settings.vue keep max-w-3xl and replace nested card framing with section spacing and a divider. Keep names paired at sm and above. Give email and URL full rows with their own hints.
2. Keep the preference select beside its saved-state summary on wide screens. Stack it on mobile. Keep separate submit and reset groups with wrapping status messages. Preserve the leave dialog and failure recovery.

## Scope

Apply to /settings after the shell update. Verify the states below. Exclude merging forms, profile semantics and navigation guards.

## Validation

- Product and interface — Check missing profile, long URL, invalid email, all preference states, unsaved edits, failed save, reset and cancelled navigation. Verify no action submits the other form or hides beneath mobile navigation.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/settings-workflow.test.ts tests/translations.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if either form loses independent state or the leave guard changes.

## Design documentation

After acceptance and validation — None required.
