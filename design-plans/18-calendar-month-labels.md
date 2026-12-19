# Label every month represented in Daily focus

Written against: 367cff9de989864d2b6ad755ade1b4fb5de94797 plus the local activity calendar and redesign. Preserve uncommitted work. Paths below are relative to apps/web. Run checks from the repository root.

## Evidence chain

- Surface — Daily focus on /progress at desktop and phone widths.
- Problem — September 28 through December 19, 2026 showed Sep, Nov and Dec. Selecting the second Monday displayed Oct 5, 2026, even though the header skipped October.
- Design evidence — docs/progress.md specifies twelve Monday-start weeks through today. The calendar's exact date readout and week captions must describe the same days.
- Owner — app/components/progress/ActivityCalendar.vue renders Monday labels with a special first day and an i >= 14 guard. October 5 has index 7 and October 12 is outside the first seven days of the month.
- Uncertainty — Adjacent captions can be wider than a single mobile column. Check the actual rendered label bounds.

## Design decision

Derive one caption per represented calendar month from the existing day array. Align it with that month's first visible Monday. If the range ends before a new month's first Monday, use the final partial week containing that month. Stagger closely spaced captions on narrow screens.

## Reuse

Use activityDays from app/utils/progress/activity.ts, the month formatter from app/components/progress/ActivityCalendar.vue and the existing twelve-column grid. Keep UTC formatting for the already localized civil dates. Do not apply the browser offset a second time.

## Changes

1. In app/utils/progress/activity.ts add a pure helper accepting the ordered days from activityDays. Iterate once, comparing UTC year and month with the previous day. Start each new month with its first visible date and one-based column `Math.floor(index / 7) + 1`. Update that entry to the first Monday of the same month if one occurs. Never move it to a later Monday. Return one entry per year-month in chronological order. Empty input yields no entries.
2. In app/components/progress/ActivityCalendar.vue compute captions from days. Replace the Monday-only loop and index cutoff with the entries keyed by year-month. Render the existing localized month label in its assigned column. Match the cell grid's horizontal gaps and align the last column's text to the end so it stays inside the card.
3. Below sm, put a caption on a second row when it follows a first-row caption by one column. Use explicit grid rows so later headings return to the first row. Keep captions on one row at larger widths where they fit. Preserve the weekday column, colors, legend, selected date output and arrow-key navigation.
4. Add tests in tests/activity.test.ts for the dates below. Assert caption order and column numbers independently of localized strings.

## Scope

- Inherit — Every valid calendar response rendered on Progress, including zero-activity days.
- Verify — Activity refresh and selection after resizing.
- Exclude — API aggregation, range length, completion rules, time zones, intensity bands and calendar cell placement.

## Validation

- Product — Select October 5 in the original range. The readout must identify October 5 and the heading above week two must say Oct.
- Interface — Check 320×568, 390×844, 639px, 640px and 1440×900. Measure the text bounds of adjacent captions for overlap. Check both edges, no horizontal scrolling, and no labels for future-only dates.
- System — Exercise these inclusive ranges with synthetic zero-valued data. Verify dates and seconds remain unchanged.

| Range | Expected captions and one-based columns |
| --- | --- |
| Sep 28–Dec 19, 2026 | Sep 1, Oct 2, Nov 6, Dec 11 |
| Nov 30, 2026–Feb 15, 2027 | Nov 1, Dec 2, Jan 6, Feb 10 |
| Jan 12–Apr 1, 2026 | Jan 1, Feb 4, Mar 8, Apr 12 |
| Jan 12–Mar 31, 2026 | Jan 1, Feb 4, Mar 8 |

- Repository — Run `npm --prefix apps/web test -- tests/activity.test.ts tests/progress.test.ts` and `npm --prefix apps/web run check`. Expect passing tests, lint and type checks. Verify visual alignment separately.

## Stop conditions

Stop if the input no longer starts on Monday, dates are incomplete or correcting the display would require changing the server range. Keep invalid-response handling intact.

## Design documentation

After acceptance and validation, record the first-visible-Monday rule and partial-final-week behavior in docs/progress.md.
