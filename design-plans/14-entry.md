# Align account entry and first-use guidance

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — /auth routes, /onboarding and the transition into /map.
- Current presentation and owner — app/layouts/blank.vue already centers content. app/components/auth/AuthForm.vue and AccountRecoveryForm.vue use different brand and form framing. app/pages/onboarding.vue already routes into a guided workflow.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Retain centered authentication. Align branding and spacing, then present plan choice, first topic and first session as a continuous sequence using existing screens.

## Reuse

Follow app/components/auth/AccountRecoveryForm.vue for BrandLogo, max-w-md and heading rhythm. Preserve app/components/onboarding/PlanPicker.vue, FirstSessionGuide.vue and the existing blank layout.

## Changes

1. In app/components/auth/AuthForm.vue and app/components/auth/AccountRecoveryForm.vue align the logo, heading, hint and one form surface. Keep password guidance, recovery links, error focus and confirmation states. Allow natural scrolling on short screens.
2. In app/pages/onboarding.vue keep max-w-lg and the account menu. Stack the header at narrow widths, use one selected plan treatment and one Continue action. Keep the existing next-topic explanation.
3. In app/pages/map.vue when the first-topic guide is visible use its title and guidance above the create form. Keep the usual empty-state heading and description for dismissed guides. Preserve create, skip and resume paths.

## Scope

Apply to /auth routes, /onboarding and the transition into /map. Verify the states below. Exclude new onboarding steps, account changes and modifications to /connection.

## Validation

- Product and interface — Check login, registration, recovery, invalid token, pending, no plans, long plan names and a fresh account through first focus. Dismiss the guide and reload. Verify the empty form still explains its task.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/auth-workflow.test.ts tests/account-recovery.test.ts tests/onboarding-workflow.test.ts tests/first-session-guide.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if an existing user must repeat onboarding or auth redirects change.

## Design documentation

After acceptance and validation — None required.
