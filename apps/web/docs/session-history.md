# Session history

`/history` lists the signed-in account's sessions, newest first, in pages of 12. Search uses the API's supported keyword match over topic labels and session notes. Status badges distinguish active, paused, automatically saved, target reached and shorter manually saved sessions; automatic saving is identified by `autoClosedAt`, not merely `status: saved`.

`useSessionHistory` owns loading, pagination, search and account/request isolation. It fetches topic labels only for IDs on the visible page and keeps session links usable if a label lookup fails. A removed final page reconciles to the new last page. Errors preserve the last successful page; refresh retries the read. The UI offers notes, saved thoughts and reflection links directly to the session workspace. Existing reflections can be edited there, and missing reflections can be added after a session has ended.

The backend closes expired paused sessions before listing, so sessions automatically saved while the user was away appear on refresh. There are no client-only status filters that would misrepresent server-wide result counts. There is no automatic retry of mutations or exposure of trashed thoughts.

Focused tests cover server pagination/search, failed label lookup, stale reads, account changes and final-page reconciliation. All visible text uses the history translation namespace and all layout styling uses Tailwind.

The timeline groups adjacent sessions on each returned page by local start date. Each group shows its full date and each session retains a local time and machine-readable timestamp. A day spanning two pages has a heading on both. Grouping preserves the server's order and never fetches another page.
