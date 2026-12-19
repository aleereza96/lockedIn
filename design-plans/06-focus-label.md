# Use the tab's actual name in the focus guide

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — the guided active session on /sessions/[sessionId] and its child views.
- Current presentation and owner — app/pages/sessions/[sessionId].vue renders the focus step above a tab labeled session.notes.title, “Session notes”. The guide calls it “Notes”.
- Evidence limit — Source confirms the mismatch. Verify the final presentation in a browser.

## Design decision

Refer to Session notes by its displayed name.

## Reuse

Use the exact session.notes.title wording from i18n/locales/en.json. app/components/onboarding/FirstSessionGuide.vue already resolves firstSessionGuide.focus.body.

## Changes

1. In i18n/locales/en.json change only the opening “Use Notes” to “Use Session notes” in firstSessionGuide.focus.body.
2. Read the full guide beside the tab and action labels. Preserve Brain dump, Finish and reflect and the reflection step.

## Scope

Apply to the guided active session on /sessions/[sessionId] and its child views. Verify the states below. Exclude tab renaming, routing and guide persistence.

## Validation

- Product and interface — Open a guided running session, switch to Brain dump and pause. Confirm all visible names match. End the session and verify the reflection guide still appears.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/translations.test.ts tests/first-session-guide.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if the visible tab name has changed. Reconcile the wording against the current navigation.

## Design documentation

After acceptance and validation — None required.
