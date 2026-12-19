# Show one next step during a first session

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the uncommitted first-session guide in apps/web. Preserve those local edits. Paths below are relative to apps/web unless indicated.

## Evidence chain

- Surface — Return to /map during the first running or paused session.
- Problem — app/pages/map.vue selects the start step while the tracked topic has zero saved sessions. The user sees “Start your first focus session” alongside “Return to session.”
- Design evidence — app/layouts/default.vue places app/components/sessions/RecoveryBanner.vue above the page. It already provides the return action. The repository file apps/api/src/app/modules/topics/topics.repository.ts counts only completed and saved sessions.
- Owner — The guideStep computed value in app/pages/map.vue controls both the guide and its action.
- Scope and affected surfaces — Only the map guide's start step.
- Uncertainty — Recovery may resolve after the map loads. Validate the settled state and observe reload timing.

## Design decision

While the account has a known active session, suppress the entire start step. Keep the tracked topic so the guide can show progress after completion.

## Reuse

Use sessionStart.active.value from app/composables/sessions/useSessionStart.ts. It includes paused sessions. The existing recovery banner is the exemplar for returning to work.

## Changes

1. In app/pages/map.vue keep the disabled, loading and error guards. Replace the tracked-topic branch with the following code.

   ```ts
   if (guideTopic.value) {
     if (guideTopic.value.sessionCount > 0) return 'progress'
     return sessionStart.active.value ? null : 'start'
   }
   ```

   Preserve the empty-map branch and the existing v-if on OnboardingFirstSessionGuide. Verify that the heading, body and guide button disappear together. Do not call dismiss or clear the topic ID.

## Scope

- Inherit — Both compact and desktop map layouts.
- Verify — The recovery link, topic detail actions and session workspace guide remain available as before.
- Exclude — Changes to session loading, storage, the start dialog and the regular topic action.

## Validation

- Product — Create the first topic, see the start prompt, start a session and return to the map. Follow “Return to session,” pause and revisit the map. In both states the banner remains and the guide start prompt is absent. Finish and refresh the map. Verify the progress prompt appears.
- Interface — Repeat at 390 and 1280 px. Check reload, dismissed guide, empty map, and an active session on another topic. A tracked topic with saved sessions still shows progress.
- System — Confirm the existing reactive state drives the change without another request or persistence write.
- Repository — Run `npm --prefix apps/web test -- tests/first-session-guide.test.ts tests/session-workflow.test.ts` and `npm --prefix apps/web run check` from the repository root. Expect passing tests, lint and types. The guide tests cover persistence. Verify the page branches manually.

## Stop conditions

Stop if the local guide is missing or active sessions no longer include paused work. Report any pre-recovery flash separately before widening the change to loading behavior.

## Design documentation

None required after acceptance and validation.
