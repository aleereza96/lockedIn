# Match the session dialog heading to its available action

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local redesign and guide changes. Preserve uncommitted work. Paths below are relative to apps/web. Run checks from the repository root.

## Evidence chain

- Surface — Start session from a selected topic on /map while a session is running or paused.
- Problem — With Mathematics paused, selecting Physics opened “Focus on Physics”. The only primary action returned to the paused Mathematics workspace. This was reproduced at desktop and phone widths.
- Design evidence — app/pages/map.vue supplies the selected topic. app/components/sessions/StartDialog.vue uses that name for every heading, but the active branch links to the existing session ID. The warning says the existing session must be handled first.
- Owner — The UiDialog title binding in app/components/sessions/StartDialog.vue and session.start in i18n/locales/en.json.
- Uncertainty — The store can hold a previous result during refresh. Match the rendered branch order exactly.

## Design decision

Show “Session already in progress” when the dialog displays the return action. Preserve “Focus on {topic}” during ordinary setup. Only the heading changes.

## Reuse

Use the existing UiDialog title prop, session.start.title, session.start.alreadyActive and session.recovery.return. Read the same loading and active refs exposed by app/composables/sessions/useSessionStart.ts. No additional data request is needed.

## Changes

1. In i18n/locales/en.json add `session.start.activeTitle` with the value “Session already in progress”. Leave the existing message keys intact.
2. In app/components/sessions/StartDialog.vue keep the outer topic guard. Change the title expression to the following, using the existing template translation helper.

   ```ts
   !start.loading.value && start.active.value
     ? $t('session.start.activeTitle')
     : $t('session.start.title', { topic: start.topic.value.label })
   ```

3. Preserve loading priority, pending dismissal rules, alert, setup form, close handler and return destination. Verify the title updates when the active check resolves without reopening the dialog.

## Scope

- Inherit — Topic details and first-session guide entry points that open this dialog.
- Verify — Recovery banner, guide suppression, same-topic and different-topic sessions.
- Exclude — Session creation, resume behavior, route changes, timer logic, background reconciliation and the original topic selection.

## Validation

- Product — Run or pause Mathematics. Select Physics, open setup and verify the neutral title, existing warning and return link. Follow the link and confirm Mathematics retains its state. Repeat with Mathematics selected. With no active session, verify “Focus on Physics” and the normal setup form.
- Interface — Repeat at 320×568, 390×844 and 1440×900. Check a long topic name, a slow active check, cancellation and reopening after completion. The return branch must never display a different topic's name.
- System — No extra session lookup or duplicate dialog. Verify both translation keys resolve. Translation compilation alone cannot validate the branch.
- Repository — Run `npm --prefix apps/web test -- tests/session-workflow.test.ts tests/first-session-guide.test.ts tests/translations.test.ts` and `npm --prefix apps/web run check`. Expect passing tests, lint and type checks.

## Stop conditions

Stop if the return action no longer uses the existing active session or the dialog has acquired a separate state for switching topics. Recheck the heading against that state before editing.

## Design documentation

After acceptance and validation, no separate documentation change is required.
