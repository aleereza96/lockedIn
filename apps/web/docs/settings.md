# Account settings

`/settings` contains independent profile and progression preference forms. `useAccountSettings` accesses the existing API namespaces and repositories; pages never call transport directly. Profile and preference failures can be retried independently without discarding the other form. Inputs are disabled while a save is pending; failed saves preserve edits and do not retry automatically. Reset restores the most recently loaded or saved values locally. Late responses are ignored after page disposal or account changes.

A missing profile is normal for a newly registered account. The form initially uses the account contact email and creates the profile through `PUT /profile/me` when saved. First and last names are optional and limited to 100 characters. Contact email is limited to 254 characters and remains separate from the account login email. The backend does not support clearing an existing profile email, so a blank field omits that update. Avatar is an optional HTTPS URL (up to 2048 characters); it is stored as text and never loaded on this page, and an empty string removes it.

Progression choices are plan default (`null`), enabled (`true`) and disabled (`false`). The displayed effective value comes from the saved backend response. Selecting plan default removes the user override rather than copying the plan's current effective value. These preferences govern future suggestions; they do not change an active session or accept a longer target automatically.

Unsaved form changes show a status message. Navigation offers a translated leave/discard dialog, pending saves block app navigation, and reloading/closing the tab triggers the browser's unsaved-change prompt. Authentication expiry can still leave the screen. Profile drafts are kept only in component memory and are not stored in browser storage.

Focused tests cover missing profiles, failures and retries, nullable progression overrides, duplicate writes, account/page isolation, local resets and input validation.
