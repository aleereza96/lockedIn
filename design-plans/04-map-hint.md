# Show the map hint only before selection

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — the populated /map view.
- Current presentation and owner — app/pages/map.vue always shows map.selectHint under TopicGraph. The same template renders TopicsTopicDetails when selected exists, so “Select a topic to see your progress” remains after progress appears.
- Evidence limit — Source confirms the mismatch. Verify the final presentation in a browser.

## Design decision

Use the same selection state for the hint and details, with opposite visibility.

## Reuse

The selected computed value from app/composables/topics/useTopicMap.ts already drives the details panel in app/pages/map.vue.

## Changes

1. In app/pages/map.vue add `v-if="!selected"` to the paragraph containing `t('map.selectHint')`. Keep its text and spacing.
2. Leave the graph legend and list in app/components/topics/TopicGraph.client.vue unchanged. Closing details should restore the hint through the existing select(null) path.

## Scope

Apply to the populated /map view. Verify the states below. Exclude empty-map onboarding, selection logic and graph positioning.

## Validation

- Product and interface — Select via node, list and sidebar. Open a direct topic link, switch topics, then close. Expect one hint only when no topic is selected. Check that hiding it leaves no blank row.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/topic-graph.test.ts tests/topic-management.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if the hint now serves a different state or selection no longer controls details.

## Design documentation

After acceptance and validation — None required.
