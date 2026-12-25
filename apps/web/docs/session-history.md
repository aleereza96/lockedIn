# Session history

`/history` lists the signed-in account's sessions, newest first, in pages of 12. Search uses the API's supported keyword match over topic labels and session notes. The selected group is sent to the server as an optional `status` filter before counting and pagination. Omitting it preserves the combined response for existing clients. Switching groups applies the current search and returns to page one.

| History group | API status | Behaviour |
| --- | --- | --- |
| Completed (default) | `completed` | Ending a session records completion whether the user reached the timer target or stopped early. Reaching a target alone does not close the session. |
| Unfinished | `saved` | A pause reaching 30 minutes ends the session automatically. The pause adds no focus time. Open the session to review notes, saved thoughts and reflections. Its timer cannot resume. |
| In progress | `active` | Running and paused sessions stay accessible until stopped or automatically closed. A running timer does not expire from inactivity alone. |

The calendar assigns each closed session's net seconds once to its local start date. Intensity represents the combined total. An amber dot and accessible text mark dates with at least one unfinished session, even when net time is zero. The API returns counts in `unfinished` alongside `seconds`. Older responses without counts still show the original totals.

`useSessionHistory` owns loading, pagination, search and account/request isolation. It fetches topic labels only for IDs on the visible page and keeps session links usable if a label lookup fails. A removed final page reconciles to the new last page. Within a group, errors preserve the last successful page; refresh retries the read. The UI offers notes, saved thoughts and reflection links directly to the session workspace. Existing reflections can be edited there, and missing reflections can be added after a session has ended.

The backend closes expired paused sessions before listing, so sessions automatically saved while the user was away appear on refresh. There are no client-only status filters that would misrepresent server-wide result counts. There is no automatic retry of mutations or exposure of trashed thoughts.

Focused tests cover server pagination/search, failed label lookup, stale reads, account changes and final-page reconciliation. All visible text uses the history translation namespace and all layout styling uses Tailwind.

The timeline groups adjacent sessions on each returned page by local start date. Each group shows its full date and each session retains a local time and machine-readable timestamp. A day spanning two pages has a heading on both. Grouping preserves the server's order and never fetches another page.
