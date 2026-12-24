# intenti synchronisation and data ownership

The five product decisions below are agreed. The technical design is proposed. Track delivery in the [roadmap](ROADMAP.md) and verify the initial migration in the [v0.5 checklist](V0.5_CHECKLIST.md).

## Product decisions

1. **Local use is permanent.** Desktop users can create a local account and work offline indefinitely without registering for a cloud service.
2. **Aim for free basic sync.** Estimate the cost of synchronising text and session records during beta before promising a price. Evaluate files, version history and managed backups separately.
3. **Sync is opt-in.** Connecting a device requires explicit consent. Signing in, matching email addresses or changing plans must never silently upload local work.
4. **Support full offline PWA use over time.** Plan an IndexedDB working copy with durable pending edits and explicit recovery behaviour.
5. **Offer optional device unlock.** Let desktop users choose to reopen a local account through the operating system’s unlock mechanism. Keep password sign-in available. Device unlock grants no cloud access by itself.

Users retain ownership of their work. Preserve access to local records, editing and portable export through disconnection, cancellation and downgrade. Maintain independent backups because synchronisation can propagate deletions.

## Current boundaries and target architecture

| Client | Today | Proposed path |
| --- | --- | --- |
| Desktop | Nuxt → Tauri → local NestJS → SQLite. Restart requires sign-in. | Keep local reads and writes. A background worker exchanges changes with the hosted API after linking. |
| Mobile PWA and web | Nuxt → hosted NestJS → PostgreSQL. The service worker provides an offline fallback page. | Start with hosted writes feeding the same change log. Add per-account IndexedDB storage and a local outbox to the PWA in v1.x. |
| Hosted service | Stores web accounts and their work. | Coordinate authenticated devices, revisions, operation receipts, incremental changes and recovery. |

The PWA already sends hosted account activity to the server. Opting out of desktop sync leaves those records separate. Until offline PWA support ships, show failed or pending saves accurately.

## Linking, disconnection and recovery

- Authenticate the cloud account separately. Preview the local and remote accounts, counts, data categories and destination before moving any records.
- Offer **Keep separate** (default), **Upload a copy** (one-time import) and **Merge and sync** (ongoing two-way exchange). Neither import nor merge replaces a dataset. Preserve independent records even when titles match.
- Bind each local profile to one cloud account at a time. Scope device registration, cursors, receipts and queues to that account. Never replay one account’s pending work into another. Re-linking to the same account reuses existing identities.
- On disconnect, stop transfers, revoke device access and keep local data. Explain any unsent changes and what remains hosted. Treat cloud deletion as a separate explicit action. Publish retention and export windows before offering cloud-only storage.
- Keep credentials out of synchronised records and exports. Use platform credential storage for optional unlock, support revocation and test password fallback. The current SQLite file is unencrypted. Disclose that separately from sign-in protection.
- Use encrypted transport, hosted encryption at rest and account isolation. Restrict server operations to the authenticated owner. Keep cloud AI processing separately opt-in. End-to-end encryption remains an open design question.

## Data model before the knowledge library

Retain numeric primary and foreign keys locally. Give each synchronisable record an immutable, client-generated UUID (`syncId`), an acknowledged server version (`version`, initially zero), creation and modification timestamps, and a nullable deletion timestamp (`deletedAt`). Use UTC timestamps for display and auditing. Detect concurrent edits by version, independent of device clock differences.

1. Add fields and backfill existing rows through numbered [SQLite migrations](apps/desktop/migrations) and [PostgreSQL changelogs](database). Preserve original content, timestamps, ownership and relationships. Replaying an upgrade must leave assigned UUIDs unchanged.
2. Validate uniqueness, non-null identity and owner-scoped references before enforcing constraints. Translate relationships to UUIDs at the exchange boundary. Reject cross-owner links.
3. Give session notes stable identity before bookmarks refer to them. While there is one note per session, a persisted note UUID alongside the existing text can preserve the current API. Retain that identity if notes later move to a separate table. Give bookmarks and source links their own UUIDs.
4. Keep deletion markers for replicated deletions. Define retention before enabling sync. A device older than retained history must refresh from a snapshot and reconcile unsent edits before resuming.

| Scope | Records |
| --- | --- |
| First exchange | Topics, edges, completed and saved sessions, pause history, notes, saved braindumps, reflections, bookmarks and source URLs |
| Later | Projects, selected preferences and optional attachment content |
| Device-specific | Credentials, unlock settings, window layout, local drafts and active timers. Design live timer handoff separately. |
| Recompute | Statistics, streaks and heatmap totals from accepted source records |

## Incremental exchange

1. Save an edit and its pending operation in one local transaction. Include an operation UUID, record UUID, base version, change and device identity. Keep offline edits durable across restarts.
2. Push pending operations in dependency order. Validate ownership and permissions on the server. Commit the accepted mutation, new revision, change-log entry and operation receipt together. Hosted web writes also enter the log.
3. A repeated operation returns its prior result. Acknowledge only the operation sent, preserving later edits. Retry transient failures with backoff. Pause on authentication failure until the correct account reconnects.
4. Pull pages using an opaque account-scoped cursor. Apply changes and advance the cursor in one transaction. Avoid re-enqueuing remote changes. Reconcile locally pending edits before applying incoming revisions.
5. Trigger exchange on startup, foreground return, connectivity recovery, shortly after edits, periodically while active and on manual request. No persistent connection is required.

| Concurrent changes | Resolution |
| --- | --- |
| Separate records or independent fields | Keep both records or merge fields when the common base proves they are independent. |
| Same written content | Preserve both versions with their origins. Let the user select or combine them. |
| Delete versus edit | Keep the deletion marker and a recoverable copy of the edit. |
| Topic links | Validate ownership and graph integrity before accepting a change. Surface rejected changes. |
| Preferences | Use the latest server-accepted value. |

Show local-only, pending, syncing, synced, offline or attention-needed status. Show “synced” only after acknowledgements and a successful pull. Settings should expose devices, last successful exchange, pending work, conflicts, manual sync, disconnect and export.

## Beta experiment and release decision

Use synthetic records. Capture a thought on the hosted PWA and retrieve it on a linked desktop. Edit it offline on desktop and independently on the web. Restart desktop, reconnect, drop an acknowledgement and retry. Verify both versions survive, no record duplicates and a second account sees nothing. Repeat with a deletion, a stale cursor and a revoked device. Test two offline clients once IndexedDB is available.

Before public sync, verify migration recovery, quota behaviour, account switching and restore from an independent backup. Measure storage, transfer and support costs. Consider separate [entitlements](ENTITLEMENTS.md) for basic sync, device count, attachments, storage, retention and cloud backup. Revisit the [pricing experiments](MONETIZATION.md) using those results.
