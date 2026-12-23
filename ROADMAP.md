# intenti product roadmap

**Draft for discussion.** Priorities reflect expected usefulness, product fit and implementation effort. Validate them against user feedback before committing to dates or pricing.

intenti connects focused work with a searchable record of what people learned, decided and left unfinished. A returning user should be able to pick up where they left off.

## Proposed releases

Priority indicates importance. Release order also accounts for related work. Source links are P0 and ship alongside organisation features in release 2.

| Rank | Priority | Feature | Expected value | Effort |
| --- | --- | --- | --- | --- |
| 1 | P0 | Knowledge library | Very high | Medium |
| 2 | P0 | Save and download notes | High | Low |
| 3 | P0 | Unfinished sessions | High | Low |
| 4 | P0 | Source links | High | Low |
| 5 | P1 | Projects | Very high | Medium–high |
| 6 | P1 | Visual statistics | High | Medium |
| 7 | P1 | File attachments | High | Medium–high |
| 8 | P1 | Map redesign | High | High |
| 9 | P2 | AI retrospective insights | Very high | High |
| 10 | P2 | Optional weekly score | Medium | Medium |
| 11 | P2 | Growth plans | High | High |
| 12 | P3 | Badges and milestones | Medium | Medium |
| 13 | P3 | Shared sessions and accountability groups | Medium | Very high |

### Release 1 — Find past work

- Browse and search notes, braindumps and reflections without opening a session or topic. Filter by type, topic and date. Link back to the original session.
- Bookmark important entries and download individual notes in a portable format such as Markdown.
- Separate unfinished sessions in history. Keep their notes, reflections and heatmap activity. Try a distinct colour plus a non-colour cue for days with unfinished work.

**Check** whether someone can find and download a thought from last month without remembering its topic.

### Release 2 — Organise work

- Attach source URLs to session notes. Show titles and favicons when available and make sources searchable in the library.
- Let users optionally group sessions by project. A topic describes the subject, such as typography. A project describes the outcome, such as a portfolio redesign. Skip workspaces, boards and subtasks.
- Attach images, PDFs and documents to notes and reflections. Define file size and storage limits before offering hosted storage.

**Check** whether someone can reopen a project and find its sessions, sources and files together.

### Release 3 — Understand progress

- Visualise time by topic and project, consistency, focus by time of day and quality trends. Give each chart a specific question to answer.
- Prototype the [personal constellation concept](VISUAL_IDENTITY.md) for the **Map**. Topics become stars, sessions add light and relationships form constellations. Test whether people can still find a topic and start work quickly. Keep the activity heatmap separate.
- Offer an opt-in weekly score based on focus and session quality. Explain the calculation, handle missing ratings explicitly and avoid rewarding long hours or penalising rest days.

**Check** whether people can identify a useful pattern and understand how their own records support it.

### Release 4 — Review and plan

- Offer retrospective AI analysis of sessions, notes and reflections. Surface recurring distractions, relationships between notes and patterns in focus. Link observations to supporting entries. Let users choose what to include.
- Start growth plans with manual goals, target hours or sessions and project milestones. Validate demand before adding personalised suggestions or adaptive plans.

**Check** whether a weekly review helps someone decide what to do next.

### Backlog — Recognition and collaboration

- Recognise meaningful milestones such as completing a project or revisiting an old note. Avoid currencies and leaderboards.
- Test private, invite-only live focus sessions first. Consider persistent accountability groups with explicit progress-sharing controls later. Keep personal notes private by default.

## Pricing experiments

See [monetisation ideas](MONETIZATION.md) for native app licences, sync options and illustrative pricing. These experiments are separate from the release schedule.

## Scope rules

1. Keep starting a session quick. Projects, scoring and planning remain optional.
2. Prefer extending existing screens when the workflow fits.
3. Keep captured knowledge accessible outside sessions and after a subscription ends.
4. Introduce advanced controls as people need them.
5. Validate repeat use before expanding into project management or social features.

See the [web redesign plans](design-plans/README.md) for screen-specific work.
