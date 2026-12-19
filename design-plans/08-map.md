# Make the desktop map fill its workspace

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local web changes, including the first-session guide and plans 01–03. Preserve uncommitted work. Paths are relative to apps/web. Run commands from the repository root.

## Evidence chain

- Surface and scope — the populated /map workspace at xl and above, with a responsive fallback below xl.
- Current presentation and owner — app/pages/map.vue adds page padding and a separate details column. app/components/topics/TopicGraph.client.vue limits the graph to min(68dvh,760px). reveal currently assumes the whole host is usable.
- Evidence limit — The redesign is a requested direction. Current screenshots were unavailable. Compare the proposed layout with the current screen before rollout.

## Design decision

Use the space remaining below a compact toolbar for the graph. Float details on the right and keep the selected node visible. Depends on plan 07 and preserves plans 04–05.

## Reuse

Keep VueFlow, fitOptions, reveal, TopicDetails, TopicsCreateForm, UiDialog and the existing graph legend/list. Use bg-bg, bg-surface, border-border and the current 18rem details width.

## Changes

1. In app/pages/map.vue keep the h1, Refresh and Add topic in one wrapping toolbar. Drop the eyebrow on populated maps. Keep recovery, alerts and guide in normal flow. Keep the first-topic form centered. Open subsequent creation in UiDialog with the existing form and pending/cancel handlers. Avoid nested forms.
2. In app/components/topics/TopicGraph.client.vue let the positioned graph host fill a flex-1 min-h-0 parent. Remove the height cap and outer card framing for populated desktop maps. Use a faint border-token dot pattern behind nodes. Keep the current minimum height as a scrolling fallback for short windows.
3. Place zoom and Fit at bottom left. Move the legend, pan and size help into an expandable map help area. Keep the list reachable without panning. Show map.selectHint only without selection. Preserve the first-use guide and keyboard hints.
4. Position one TopicDetails instance at the right with bounded height and internal scrolling. Reserve its occupied rectangle when calculating Fit and reveal. Recheck visibility after selection, panel resize and sidebar collapse. Preserve manual zoom and node positions unless Fit is invoked. Keep the stacked fallback below xl until plan 09.

## Scope

Apply to the populated /map workspace at xl and above, with a responsive fallback below xl. Verify the states below. Exclude new graph physics, persistence, API changes and editing workflows.

## Validation

- Product and interface — Compare screenshots with 1, 12 and 100 topics at 1279, 1280 and 1440 px including a short window. Select a right-edge node, Fit, collapse the rail, drag, close and reopen. No selected node or control may sit under the panel. Test add, cancel, connect, edit and delete confirmation without committing a deletion.
- System — Check at 390×844 and 1440×900, plus either side of any changed breakpoint. Use existing app/assets/css/main.css tokens, preserve keyboard navigation and test long labels. Check new copy in i18n/locales/en.json.
- Repository — Run `npm --prefix apps/web test -- tests/topic-graph.test.ts tests/topic-management.test.ts tests/first-session-guide.test.ts`, then `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Record browser results separately.

## Stop conditions

Stop if overlay geometry cannot preserve keyboard reveal, existing graph gestures or modal focus. Keep stacked details available until resolved.

## Design documentation

After acceptance and validation — Record the available canvas bounds and overlay rules in README.md.
