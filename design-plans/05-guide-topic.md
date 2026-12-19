# Identify the topic behind the guide action

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — the start step on /map.
- Current presentation and owner — app/pages/map.vue calls sessionStart.open(guideTopic) while app/components/topics/TopicDetails.vue emits start for selected. Both use session.start.action even when those IDs differ.
- Evidence limit — Source confirms the mismatch. Verify the final presentation in a browser.

## Design decision

Name the guide's target only when a different topic is selected. Keep both existing actions.

## Reuse

Use the topic interpolation pattern from session.start.title in app/components/sessions/StartDialog.vue and the existing UiButton in app/pages/map.vue.

## Changes

1. Add `firstSessionGuide.start.action` with English text “Start session for {topic}” in i18n/locales/en.json.
2. In app/pages/map.vue use `selected && selected.id !== guideTopic.id` inside the existing guideTopic and start guards. In that case render the new key with `{ topic: guideTopic.label }`. Otherwise keep session.start.action. Allow long names to wrap with `[overflow-wrap:anywhere]` on the label.
3. Keep the existing pending state, click handlers, guide dismissal and active-session suppression. Verify the setup dialog names the target indicated by each button.

## Scope

Apply to the start step on /map. Verify the states below. Exclude renaming the topic details action and changing the guided topic.

## Validation

- Product and interface — Track A, select B and open each dialog separately. Cancel between attempts. Confirm the guide targets A and details target B. Repeat with A selected, no selection, paused work and a 200-character name.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/first-session-guide.test.ts tests/session-workflow.test.ts tests/translations.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if the guide target follows every selection or both actions now always open the same topic.

## Design documentation

After acceptance and validation — None required.
