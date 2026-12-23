# intenti product roadmap

**Draft for discussion.** Priorities reflect expected usefulness, product fit and implementation effort. Validate them against user feedback before committing to dates or pricing.

intenti connects focused work with a searchable record of what people learned, decided and left unfinished. A returning user should be able to pick up where they left off.

## Release strategy

Numbered milestones describe the work. Version numbers describe what users receive. Milestone 2 is the first official launch, **v1.0**.

| Version | Audience | Goal |
| --- | --- | --- |
| v0.1 alpha | Founder and close friends | Validate the existing focus and reflection workflow. |
| v0.5 private beta | 10–30 invited users | Deliver milestone 1 and observe everyday use. |
| v0.6–0.9 beta | Early adopters | Fix friction, test milestone 2 and rehearse upgrades and recovery. |
| v1.0 public launch | Everyone | Ship milestones 1 and 2 together, free of charge, once the launch checks pass. |
| v1.1 and later v1.x updates | Public | Deliver milestone 3 in smaller updates. |
| v2.0 | Public | Target milestone 4 if recurring demand supports managed sync and optional subscriptions. |

Milestone 5 remains unversioned until the earlier releases establish demand.

### Beta feedback and launch decision

Allow two to four weeks of regular use before deciding what to polish. Ask participants to show how they start a session, capture a thought and find it again later. Look for voluntary return visits, notes and reflections people revisit, recurring friction and features they skip. Ask what they would miss if intenti disappeared.

Give repeated behaviour more weight than individual requests. Fix recurring obstacles, then repeat the affected tasks with beta users. Extend the beta if people still struggle to resume work or recover their data.

### Required before v1.0

Test these during the beta on each supported desktop platform. Hold the public launch until all five checks pass.

- [ ] **Manual backup and restore** — Export a versioned local database backup and restore it on a fresh installation. Verify sessions, notes, braindumps, reflections, projects and their relationships.
- [ ] **Safe database migrations** — Upgrade populated databases from supported beta versions. Verify record counts and links, then simulate a failed migration and recover the previous data.
- [ ] **Reliable app updates** — Install an update over a beta build and verify the app reopens with settings and records intact. Test recovery from an interrupted update.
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
| 4 | P1 planning | Connectivity | Cross-device sync, managed storage and an optional subscription |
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

**Check** whether people can reopen a project, find a familiar topic and start work quickly, even on a crowded Map.

### Milestone 3 — Understanding and storage

- Visualise time by topic and project, consistency, focus by time of day and quality trends. Give each chart a specific question to answer.
- Offer an opt-in weekly score based on focus and session quality. Explain the calculation, handle missing ratings explicitly and avoid rewarding long hours or penalising rest days.
- Attach images, PDFs and documents to notes and reflections. Define file size and storage limits before offering hosted storage.
- Extend the v1.0 backup and restore workflow to include attached files. Keep earlier backups readable.

**Check** whether people can identify a useful pattern and restore their records and attachments on a fresh installation.

### Milestone 4 — Connectivity

- Sync across devices, including changes made offline. Offer managed attachment storage and recovery of earlier versions.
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

## Native app planning — P1, alongside milestones 1–3

- Define local data ownership, portable exports and a versioned backup format. Test restore across beta upgrades before v1.0.
- Plan how devices identify records, reconcile conflicting edits and handle deletions. Keep independent recovery copies because sync can propagate accidental deletion.
- Outline how subscriptions would enable hosted features and how users could retrieve cloud files before cancellation takes effect.

Use these findings to assess milestone 4 before building hosted services. See [monetisation ideas](MONETIZATION.md) for pricing experiments and alternative sync models.

## Scope rules

1. Keep starting a session quick. Projects, scoring and planning remain optional.
2. Prefer extending existing screens when the workflow fits.
3. Keep captured knowledge accessible outside sessions and after a subscription ends.
4. Introduce advanced controls as people need them.
5. Validate repeat use before expanding into project management or social features.

See the [web redesign plans](design-plans/README.md) for screen-specific work.
