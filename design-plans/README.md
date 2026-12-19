# lockedIn web redesign roadmap

Start with the map and first session. A returning user should be able to select a topic, start work, pause, resume and reflect without losing their place.

Plans 01–03 were implemented previously. Preserve their active-session guard, precise durations and history translations. Plans 04–06 address source-verified mismatches. Plans 07–15 describe proposed layouts. No current rendered baseline was available during planning.

## Delivery order

| Phase | Work in order | Ready to move on when |
| --- | --- | --- |
| 1 · Guidance | [Show the map hint only before selection](04-map-hint.md) · [Identify the topic behind the guide action](05-guide-topic.md) · [Use the tab's actual name in the focus guide](06-focus-label.md) | Selection, action targets and tab labels agree in every guide state. |
| 2 · Navigation | [Give navigation and account controls predictable places](07-shell.md) | All destinations, recovery and account controls remain reachable on both sides of lg. |
| 3 · Map | [Make the desktop map fill its workspace](08-map.md) · [Keep map actions within reach on small screens](09-mobile-map.md) | Fit and selection keep the node visible beside the panel and above the sheet. |
| 4 · Focus | [Keep timer and session actions together](10-focus.md) | Notes and music survive tab switches. Leaving and returning preserves active work. |
| 5 · Review and preferences | [Group history into a compact timeline](11-history.md) · [Make saved focus and next targets easy to compare](12-progress.md) · [Organize settings into compact independent sections](13-settings.md) | Search, totals and independent saves match the baseline. |
| 6 · First visit | [Align account entry and first-use guidance](14-entry.md) | New users can reach their first session and returning users can skip guidance. |
| 7 · Conditional analytics | [Gate the activity heatmap on complete daily data](15-activity.md) | Daily data is complete and the date policy is agreed. No earlier release depends on this phase. |

## Before changing the shell

After phase 1 capture the existing map and running session at 390×844 and 1440×900 using a test account. Prototype these two screens together before broad rollout. Compare the same topic names, states and window sizes. Use the following layouts as starting points.

| Screen | Desktop | Phone |
| --- | --- | --- |
| Map | Collapsible sidebar, compact toolbar, remaining space for graph, floating details on right | Account header, graph, floating add action, expandable details above bottom links |
| Active session | Back link, topic, centered timer, controls, notes and optional music | Same reading order, compact timer, no app navigation covering the keyboard |

Keep the dark palette, violet actions, Inter and JetBrains Mono. Use spacing and dividers for related content. Reserve raised surfaces for overlays and controls. Keep one primary action per task area and use existing button variants. Name distinct targets explicitly. Keep motion optional.

## Release checks

1. Use one reviewable change per plan. Land the shell before map geometry. Plan 10 can proceed after the shell independently of the mobile sheet. Plans 11–13 can proceed independently after the shell. Merge map edits before plan 14.
2. Record before and after captures for empty, populated, selected, paused, long-name and error states. Check 320 px, 390 px, landscape, and both sides of 1024 and 1280 px. Check keyboard navigation, reduced motion, touch and software keyboard overlap.
3. Run each plan’s focused checks and `npm --prefix apps/web run check` from the repository root using the Node version in .nvmrc. Record failures and browser observations separately.
4. Walk through sign-in → topic creation → session → notes → pause → return → finish → reflection → history → progress. Check settings edits and logout separately. If an action becomes unreachable, data changes or drafts disappear, hold that change and preserve the last working layout.

## Post-redesign audit follow-up

These independent corrections follow the desktop and mobile audit. The suggested order prioritizes the issue that affects the most screens.

1. [Keep topic names inside rows and dialogs](16-topic-name-wrapping.md) covers History, Progress and the map dialogs.
2. [Match the session heading to the return action](17-active-session-heading.md) covers running and paused sessions.
3. [Label every month in Daily focus](18-calendar-month-labels.md) covers week boundaries and narrow screens.

Plans 16–18 are implemented. Each plan includes a reproduction, source locations, acceptance checks and focused test commands.
