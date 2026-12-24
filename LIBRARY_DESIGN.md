# intenti Library

**Selected direction for v0.5** — One searchable collection, with a layout that adapts to the available space and whether an entry is open. Users can also write a standalone note without starting a session. Titles are optional.

The central test is simple. Someone remembers writing about “contrast” last month but has forgotten the topic. They should be able to find the passage, read it in context and take a copy away.

## A · Browse and search

![Desktop Library with four results for contrast across notes, braindumps and reflections](design-plans/library/browse.png)

Open **Library** from the sidebar between Map and History. Start with a full-width list, newest first, and no selected entry. Keep search above the results. On first use, offer **New note** and explain that session notes, saved braindumps and reflections appear here automatically.

- Show one row per entry with a type icon and text label, topic when present, date, display title, excerpt and bookmark. Keep discarded braindumps out of the Library.
- Search titles, bodies, source titles and URLs together. Highlight matches in context. If a match is deep in a note, show the surrounding sentence. A matching source takes the reader to its parent note.
- Combine type, topic, date and **Bookmarked** filters. Offer newest and oldest first. Preserve filters when clearing search and provide a separate way to reset everything.
- Show distinct states for an empty library, no matches and a failed request. Preserve the query on retry.

## B · Read alongside the list

![Desktop split view with Typography selected, a readable note, source link and session shortcut](design-plans/library/split-view.png)

Selecting a result narrows the list and opens the reader beside it. Keep the original navigation visible, highlight the selected row and let the panes scroll independently. Selecting another result updates the reader in place. Closing it restores A with the same selection in view.

Place the entry type, optional topic and date above the content. Keep bookmark and note download actions close at hand. Offer copy and edit without a permanent formatting toolbar. Render Markdown safely, preserve line breaks and let long URLs wrap. Show source titles and hostnames below the note. **Open session** and duration appear only for session-linked entries.

Support keyboard navigation through results, Enter to open and Escape to return focus to the selected row. Protect unsaved edits when switching entries or closing the reader.

## C · Search and read on mobile

![Phone search results and full-screen reader with Back to Library, bookmark and download actions](design-plans/library/mobile.png)

Use the single-pane flow whenever there is too little room for a comfortable split view. Keep search and Bookmarked visible. Group the other filters under **Filters** and indicate when they are active. Tap a result to open the full-screen reader. Back restores the query, filters, sort order and scroll position. Resizing should preserve the open entry and draft.

## Writing a standalone note

The mockups predate the standalone note decision. The proposed addition is a **New note** action beside Library on desktop and an accessible plus button in the mobile header.

1. Open an editor in the reader area or full screen on mobile. Focus the body so writing can begin immediately. Title and topic are optional.
2. Save directly to the Library. Creating a note must never start a timer, fabricate a session or affect focus statistics. Keep failed saves recoverable and label unsaved work clearly.
3. Allow the same search, editing, bookmarks, source links, copying and Markdown export as a session note. Hide missing metadata and session actions.
4. Edit a session-linked note in place so the session and Library show the same record. Preserve its identity, bookmarks and links across edits.

### Display titles

| Entry | Display rule |
| --- | --- |
| Note with a title | Use the trimmed title. Editing the body leaves it unchanged. |
| Note without a title | Use the first meaningful line of the body, ignoring blank lines and Markdown heading markers. Clearing a title restores this behaviour. |
| Saved braindump or reflection | Derive the heading from the first meaningful line. No separate title field. |

Derive fallback titles for display only. Avoid duplicating the first line in the excerpt, reader or exported file. Truncate long headings in the list while keeping the full text accessible.

## Visual and implementation boundaries

Use the existing dark surfaces, hairline dividers, restrained violet selection and readable text. Keep the [celestial identity](VISUAL_IDENTITY.md) in the brand mark. The Library needs clear text and generous space. Treat the images as layout references and use the existing app components for navigation, icons and controls.

Follow the [sync architecture](SYNC_ARCHITECTURE.md) for owner-scoped records and stable identities. Preserve existing session note UUIDs. Give standalone notes independent UUIDs. Folders, nested documents, tagging systems and rich editing can wait for feedback.

Track implementation and release checks in the [v0.5 checklist](V0.5_CHECKLIST.md#3-build-the-knowledge-library).
