# Progress overview

`/progress` reads every topic page after resolving progression (which first reconciles expired pauses). Totals include only completed/saved sessions in current topics; active sessions and deleted history are excluded. The overall average is total focused seconds divided by total saved-session count, not an average of topic averages. Topic bars show each topic's share of focused time and retain a numeric duration.

The target panel uses the backend's current target, average of up to five recent sessions, eligibility and reason. Suggestions are optional and accepted only when starting a session from the map. Preferences link to settings. It does not predict streaks, goals or analytics unsupported by the API.

Refreshes install only a complete set of results. Partial failures show an error without replacing previously complete totals. Request/version, abort and account guards stop obsolete pagination and prevent another account's results entering the screen. Tests cover weighted totals, pagination order, partial failures and request/account races.

## Daily focus

The overview shows summary metrics, the calendar, then ranked topics and the next target. The target sits alongside the ranking on wide screens. A failed refresh retains the previous complete overview.

`GET /sessions/activity?timeZone=Asia%2FTehran` returns the authenticated account's inclusive `from` and `through` dates, requested IANA time zone and a dense `seconds` array. The first day is Monday eleven weeks before the current Monday. The last is today, based on the server clock in the browser's zone. Future dates stay blank. Reopening or refreshing Progress recalculates the range.

After pause expiry reconciliation, the database sums net focused seconds for completed and saved sessions on current topics. Each session counts in full on its local start date, including sessions that cross midnight. Grouping timestamps in the requested zone accounts for daylight saving changes. History pagination does not limit this query. A successful query fills empty dates with zero. A failed or incomplete response shows a calendar-specific retry and leaves summary metrics intact.

Select a day by tapping it or moving with the arrow keys. The readout gives the date and exact duration. The legend uses thresholds at 0, 15, 30 and 60 minutes.

Each month caption aligns with its first visible Monday. If the final week crosses into a new month before its first Monday, that last column also represents the new month. Adjacent captions use separate rows on narrow screens.
