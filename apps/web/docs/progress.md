# Progress overview

`/progress` reads every topic page after resolving progression (which first reconciles expired pauses). Totals include only completed/saved sessions in current topics; active sessions and deleted history are excluded. The overall average is total focused seconds divided by total saved-session count, not an average of topic averages. Topic bars show each topic's share of focused time and retain a numeric duration.

The target panel uses the backend's current target, average of up to five recent sessions, eligibility and reason. Suggestions are optional and accepted only when starting a session from the map. Preferences link to settings. It does not predict streaks, goals or analytics unsupported by the API.

Refreshes install only a complete set of results. Partial failures show an error without replacing previously complete totals. Request/version, abort and account guards stop obsolete pagination and prevent another account's results entering the screen. Tests cover weighted totals, pagination order, partial failures and request/account races.
