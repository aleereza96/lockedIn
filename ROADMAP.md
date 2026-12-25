# intenti product roadmap

**Draft for discussion.** Priorities reflect expected usefulness, product fit and implementation effort. Validate them against user feedback before committing to dates or pricing.

intenti connects focused work with a searchable record of what people learned, decided and left unfinished. A returning user should be able to pick up where they left off.

## Release strategy

Numbered milestones describe the work. Version numbers describe what users receive. Milestone 2 is the first official launch, **v1.0**.

| Version | Audience | Goal |
| --- | --- | --- |
| v0.1 alpha | Founder and close friends | Validate the existing focus and reflection workflow. |
| v0.5 private beta | 10–30 invited users | Deliver milestone 1 and test the mobile PWA alongside desktop. |
| v0.6–0.9 beta | Early adopters | Fix friction, test milestone 2 and rehearse upgrades and recovery. |
| v1.0 public launch | Everyone | Launch the website, desktop apps and installable mobile PWA with milestones 1 and 2, free of charge. |
| v1.1 and later v1.x updates | Public | Deliver milestone 3 in smaller updates. |
| v2.0 | Public | Target managed storage and recovery. Evaluate optional subscriptions separately from basic sync. |

Milestone 5 remains unversioned until the earlier releases establish demand.

### Website and mobile distribution

- **v0.5** — Publish a landing page with beta registration, a feedback channel and installation instructions for the progressive web app (PWA) on iOS and Android.
- **v0.6–0.9** — Add screenshots, downloads, an FAQ and privacy information. Refine mobile workflows with beta users.
- **v1.0** — Launch the public website with desktop downloads, mobile PWA access, documentation, support contacts and release notes.
- **Stretch goal for v1.0** — Evaluate packaging the existing PWA for the Apple App Store and Google Play. Pursue each independently if the benefits justify the maintenance. Store approval and platform-specific features can wait without delaying launch.
- **v1.x and beyond** — Use feedback to prioritise mobile improvements such as widgets or shortcuts. Add pricing and account management if paid plans launch.

### Data ownership and sync delivery

Follow the [sync architecture and ownership decisions](SYNC_ARCHITECTURE.md). Desktop remains usable offline indefinitely without a cloud account. Sync requires explicit consent. Aim to keep text and session sync free, subject to measured costs.

| When | Deliverable |
| --- | --- |
| Before the v0.5 library | Migrate SQLite and PostgreSQL to stable sync identities and version metadata. Preserve existing numeric keys. Define note, bookmark and source identities. Verify the [beta checklist](V0.5_CHECKLIST.md). |
| During v0.5 beta | Prototype device identity, change tracking and a transactional outbox. Design optional desktop device unlock with password fallback. |
| v0.6–0.9 | Prototype opt-in desktop linking and exchange with the hosted PWA. Test retries, account isolation, conflicts, deletion recovery and independent backups. |
| v1.0 or v1.x | Release basic sync when recovery tests and cost review support it. Keep the public launch independent of sync readiness. |
| v1.x | Add offline PWA storage through IndexedDB. Verify two-device offline editing. Offer optional desktop unlock after platform testing. |
| v2.0 | Evaluate attachment sync, longer version history and managed cloud backups separately from basic sync. |

### Beta feedback and launch decision

Allow two to four weeks of regular use before deciding what to polish. Ask participants to show how they start a session, capture a thought and find it again later. Look for voluntary return visits, notes and reflections people revisit, recurring friction and features they skip. Ask what they would miss if intenti disappeared.

Give repeated behaviour more weight than individual requests. Fix recurring obstacles, then repeat the affected tasks with beta users. Extend the beta if people still struggle to resume work or recover their data.

### Required before v1.0

Test on each supported desktop platform and the installed PWA on iOS and Android. Hold the public launch until the applicable checks pass.

- [ ] **Landing website** — Follow the desktop download and mobile installation paths. Verify privacy, help and release notes links.
- [ ] **Mobile PWA** — Install from the website, capture a note or braindump, retrieve it through search, start a session from the Map and save a reflection. Check touch targets and keyboard behaviour. Switch apps, lock the phone and reopen after interruption. Verify elapsed time, drafts and session recovery.
- [ ] **Data availability** — Explain on the website where each client saves work, what works offline and which data moves between devices. Test reconnecting after network loss and distinguish pending saves from confirmed ones.

- [ ] **Desktop manual backup and restore** — Export a versioned local database backup and restore it on a fresh installation. Verify sessions, notes, braindumps, reflections, projects and their relationships.
- [ ] **Desktop database migrations** — Upgrade populated databases from supported beta versions. Verify record counts and links, then simulate a failed migration and recover the previous data.
- [ ] **Desktop app updates** — Install an update over a beta build and verify the app reopens with settings and records intact. Test recovery from an interrupted update.
- [ ] **Crash recovery** — Force-quit during active and paused sessions. Reopen and verify the timer state, elapsed time and draft notes without creating duplicate sessions.
- [ ] **Privacy and documentation** — Publish a privacy policy covering data storage and collection, plus a short guide to first use, updates, backups and recovery. Have a beta user restore a backup using the guide.

## Development milestones

**The closer users get to doing their actual work, the quieter the interface should become.**

The knowledge library remains the highest priority. Plan native data handling alongside the feature work so users can keep their records across releases.

| Milestone | Priority | Focus | Features |
| --- | --- | --- | --- |
| 1 | P0 | Knowledge accessibility | Library, search, bookmarks, downloads, unfinished sessions and source links |
| 2 | P1 | Organisation and identity | Projects and the minimal celestial Map |
| 3 | P1, P2 for scoring | Understanding and storage | Visual statistics, optional weekly score, file attachments and attachment backup support |
| 4 | P1 planning | Connectivity | Attachment sync, managed backups and an optional subscription |
| 5 | P2 | Intelligence | Retrospective AI insights, growth plans and semantic search |
| Backlog | P3 | Social and engagement | Shared sessions, accountability groups and optional milestones |

### Milestone 1 — Knowledge accessibility

- Browse and search notes, braindumps and reflections without opening a session or topic. Filter by type, topic and date. Link back to the original session.
- Bookmark important entries and download individual notes in a portable format such as Markdown.
- Separate unfinished sessions in history. Keep their notes, reflections and heatmap activity. Try a distinct colour plus a non-colour cue for days with unfinished work.
- Attach source URLs to session notes. Show titles and favicons when available and make sources searchable in the library.

**Check** whether someone can find and download a thought from last month without remembering its topic.

### Milestone 2 — Organisation and identity

- Let users optionally group sessions by project. A topic describes the subject, such as typography. A project describes the outcome, such as a portfolio redesign. Skip workspaces, boards and subtasks.
- Apply the [minimal celestial visual identity](VISUAL_IDENTITY.md) to the existing Map graph. Follow the [selected mockup](design-plans/map-minimal-celestial.png) for the quiet background, warm stars, fine connections and violet selection ring. Preserve graph behaviour and keep the activity heatmap separate.
- Let focus time gently brighten topic stars. Test how project context helps users understand relationships without adding clutter.

#### v0.6 — Prototype the optional Unfinished constellation

Add an **Unfinished** view to the Map. Keep Topics as the default and preserve its star positions and brightness. In Unfinished, show each automatically saved session as a dim, hollow star. Use faint dotted lines to group sessions on the same topic. Keep running and paused sessions in their existing resumable flow.

Selecting a star reveals its date, recorded focus time and a note preview. Offer **View saved work** and **Start a new session** on the same topic. Keep the original record and heatmap totals intact. Stars never fade with age.

During beta, compare this view with Unfinished history on desktop and phone. Can people distinguish sessions from topics and find work worth revisiting more easily? Keep the view optional and revisit its value before expanding it.

**Check** whether people can reopen a project, find a familiar topic and start work quickly, even on a crowded Map.

### Milestone 3 — Understanding and storage

- Visualise time by topic and project, consistency, focus by time of day and quality trends. Give each chart a specific question to answer.
- Offer an opt-in weekly score based on focus and session quality. Explain the calculation, handle missing ratings explicitly and avoid rewarding long hours or penalising rest days.
- Attach images, PDFs and documents to notes and reflections. Define file size and storage limits before offering hosted storage.
- Extend the v1.0 backup and restore workflow to include attached files. Keep earlier backups readable.

**Check** whether people can identify a useful pattern and restore their records and attachments on a fresh installation.

### Milestone 4 — Connectivity

- Build on the beta sync work and any basic sync already shipped. Extend cross-device support to attachments, managed storage and recovery of earlier versions.
- Test an optional subscription for managed services. Keep local records editable and exportable after cancellation.

**Check** whether someone can edit a note offline on two devices, reconcile both edits and recover a deleted file.

### Milestone 5 — Intelligence

- Offer retrospective AI analysis of sessions, notes and reflections. Surface recurring distractions, relationships between notes and patterns in focus. Link observations to supporting entries. Let users choose what to include.
- Start growth plans with manual goals, target hours or sessions and project milestones. Validate demand before adding personalised suggestions or adaptive plans.
- Add semantic search so people can retrieve a thought without recalling the exact words.

**Check** whether a weekly review helps someone decide what to do next.

### Backlog — Recognition and collaboration

- Reconsider badges after testing the Map. If growing constellations already make progress visible, leave badges out. Otherwise test optional milestones such as completing a project.
- Test private, invite-only live focus sessions first. Consider persistent accountability groups with explicit progress-sharing controls later. Keep personal notes private by default.

## Feature flags and subscription access

Follow the [entitlement system and feature flags proposal](ENTITLEMENTS.md). Keep subscription tiers independent of focus preferences. The stages below run alongside the product milestones.

| Stage | Implementation |
| --- | --- |
| v0.5 | Register supported features and add global and beta tester flags. |
| v0.6–0.9 | Add entitlements, API quota checks and an admin plan editor with change previews and rollback. |
| v1.0 | Launch with one free plan enabling all publicly released features. Preserve offline access to local work. |
| v1.x | Measure aggregate usage and operating costs. Test pricing assumptions before deciding what to monetise. |
| v2.0, if justified | Integrate payments and introduce paid subscriptions. Verify upgrades, cancellations and downgrades. |

## Data portability

- Define local data ownership, portable exports and a versioned backup format. Test restore across beta upgrades before v1.0.
- Preserve local editing and export after a downgrade. Give users time to retrieve cloud-only files before retention expires.

See [monetisation ideas](MONETIZATION.md) for pricing experiments and alternative sync models.

## Scope rules

1. Keep starting a session quick. Projects, scoring and planning remain optional.
2. Prefer extending existing screens when the workflow fits.
3. Keep captured knowledge accessible outside sessions and after a subscription ends.
4. Introduce advanced controls as people need them.
5. Validate repeat use before expanding into project management or social features.

See the [web redesign plans](design-plans/README.md) for screen-specific work.
