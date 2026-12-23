# intenti product roadmap

**Draft for discussion.** Priorities reflect expected usefulness, product fit and implementation effort. Validate them against user feedback before committing to dates or pricing.

intenti connects focused work with a searchable record of what people learned, decided and left unfinished. A returning user should be able to pick up where they left off.

## Proposed releases

**The closer users get to doing their actual work, the quieter the interface should become.**

The knowledge library remains the highest priority. Plan native data handling alongside the feature work so users can keep their records across releases.

| Release | Priority | Focus | Features |
| --- | --- | --- | --- |
| 1 | P0 | Knowledge accessibility | Library, search, bookmarks, downloads, unfinished sessions and source links |
| 2 | P1 | Organisation and identity | Projects and the minimal celestial Map |
| 3 | P1, P2 for scoring | Understanding and storage | Visual statistics, optional weekly score, file attachments, backup and restore |
| 4 | P1 planning | Connectivity | Cross-device sync, managed storage and an optional subscription |
| 5 | P2 | Intelligence | Retrospective AI insights, growth plans and semantic search |
| Backlog | P3 | Social and engagement | Shared sessions, accountability groups and optional milestones |

### Release 1 — Knowledge accessibility

- Browse and search notes, braindumps and reflections without opening a session or topic. Filter by type, topic and date. Link back to the original session.
- Bookmark important entries and download individual notes in a portable format such as Markdown.
- Separate unfinished sessions in history. Keep their notes, reflections and heatmap activity. Try a distinct colour plus a non-colour cue for days with unfinished work.
- Attach source URLs to session notes. Show titles and favicons when available and make sources searchable in the library.

**Check** whether someone can find and download a thought from last month without remembering its topic.

### Release 2 — Organisation and identity

- Let users optionally group sessions by project. A topic describes the subject, such as typography. A project describes the outcome, such as a portfolio redesign. Skip workspaces, boards and subtasks.
- Apply the [minimal celestial visual identity](VISUAL_IDENTITY.md) to the existing Map graph. Follow the [selected mockup](design-plans/map-minimal-celestial.png) for the quiet background, warm stars, fine connections and violet selection ring. Preserve graph behaviour and keep the activity heatmap separate.
- Let focus time gently brighten topic stars. Test how project context helps users understand relationships without adding clutter.

**Check** whether people can reopen a project, find a familiar topic and start work quickly, even on a crowded Map.

### Release 3 — Understanding and storage

- Visualise time by topic and project, consistency, focus by time of day and quality trends. Give each chart a specific question to answer.
- Offer an opt-in weekly score based on focus and session quality. Explain the calculation, handle missing ratings explicitly and avoid rewarding long hours or penalising rest days.
- Attach images, PDFs and documents to notes and reflections. Define file size and storage limits before offering hosted storage.
- Provide manual local backup and restore for sessions, written entries, relationships and attached files.

**Check** whether people can identify a useful pattern and restore their records and attachments on a fresh installation.

### Release 4 — Connectivity

- Sync across devices, including changes made offline. Offer managed attachment storage and recovery of earlier versions.
- Test an optional subscription for managed services. Keep local records editable and exportable after cancellation.

**Check** whether someone can edit a note offline on two devices, reconcile both edits and recover a deleted file.

### Release 5 — Intelligence

- Offer retrospective AI analysis of sessions, notes and reflections. Surface recurring distractions, relationships between notes and patterns in focus. Link observations to supporting entries. Let users choose what to include.
- Start growth plans with manual goals, target hours or sessions and project milestones. Validate demand before adding personalised suggestions or adaptive plans.
- Add semantic search so people can retrieve a thought without recalling the exact words.

**Check** whether a weekly review helps someone decide what to do next.

### Backlog — Recognition and collaboration

- Reconsider badges after testing the Map. If growing constellations already make progress visible, leave badges out. Otherwise test optional milestones such as completing a project.
- Test private, invite-only live focus sessions first. Consider persistent accountability groups with explicit progress-sharing controls later. Keep personal notes private by default.

## Native app planning — P1, alongside releases 1–3

- Define local data ownership, portable exports and a versioned backup format. Test restore across app upgrades before adding sync.
- Plan how devices identify records, reconcile conflicting edits and handle deletions. Keep independent recovery copies because sync can propagate accidental deletion.
- Outline how subscriptions would enable hosted features and how users could retrieve cloud files before cancellation takes effect.

Use these findings to assess release 4 before building hosted services. See [monetisation ideas](MONETIZATION.md) for pricing experiments and alternative sync models.

## Scope rules

1. Keep starting a session quick. Projects, scoring and planning remain optional.
2. Prefer extending existing screens when the workflow fits.
3. Keep captured knowledge accessible outside sessions and after a subscription ends.
4. Introduce advanced controls as people need them.
5. Validate repeat use before expanding into project management or social features.

See the [web redesign plans](design-plans/README.md) for screen-specific work.
