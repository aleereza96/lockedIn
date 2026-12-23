# intenti monetisation ideas

Working notes for future experiments. Prices are illustrative USD amounts. Demand, operating costs and margins still need validation. See the [product roadmap](ROADMAP.md) for feature priorities.

## First experiment

Offer a complete local app for free and test whether people who work on several devices would pay about $25 a year for managed sync and recovery. Start with Free and Plus. Revisit Pro when people have enough saved work to benefit from recurring analysis.

The desktop prototype uses local SQLite. Managed sync would be a new service. The key use case is someone who captures a thought on one device and wants it waiting beside their work on another.

## What stays free

- Offline use on any number of devices, with no caps on local projects, sessions, session duration, notes or attachments.
- Full access to history, reflections, braindumps, source links, library search and bookmarks.
- Core statistics, map, heatmap, optional weekly score and manual goals.
- Standard exports, imports and manual local backups.

## Sync options

| Approach | What people pay for | Main trade-off |
| --- | --- | --- |
| Paid sync | Automatic updates across otherwise independent local installations | Simple offer, but friction if mobile capture becomes an everyday habit |
| Free text sync | Hosted files, automatic backups and version history | Easier adoption across devices, with ongoing costs for free accounts |
| Personal storage | One-time unlock for Google Drive or Dropbox integration, with managed sync sold separately | More control for users, more providers and conflicts to support |

Test paid sync first. Revisit free text sync if people abandon phone capture because they cannot retrieve notes on desktop.

Sync can propagate deletions. Keep recoverable snapshots separately and test restoration, conflicting offline edits and interrupted transfers. On cancellation, preserve local reading, editing and export. Publish a retention period and allow time to retrieve cloud-only files.

## Illustrative pricing

| Plan | Monthly | Annual | Proposed offer |
| --- | ---: | ---: | --- |
| Free | $0 | $0 | Complete local experience |
| Plus | $2.99 | $24.99 | Managed sync, automatic backups, 1 GB pooled cloud storage, 30 days of version history and advanced analytics |
| Pro, later | $6.99 | $59.99 | Plus features, 10 GB storage, one year of history, AI reviews, assisted growth plans and semantic note search |

Pool storage across a person's devices. Test additional storage tiers for attachment-heavy use. Define a visible monthly AI allowance after measuring the cost of a typical review. Let people choose which records to include.

## Other ways to charge

- **Lifetime Desktop** could unlock advanced local analytics, PDF reports, export layouts, local automation, themes and map environments for $29–49 once. Keep hosted services and AI separate. Define which future upgrades the licence covers before selling it.
- **Personalisation** could also be sold as individual themes or map designs. Test this as an alternative to bundling them with the desktop licence.
- **Calendar integrations** could join Plus if ongoing maintenance and repeat use justify a subscription.
- **Shared sessions** could stay free for guests while organisers pay for recurring rooms and accountability groups with progress-sharing controls.

## Questions before launch

1. How often do people move between devices, and what do they need on the second device?
2. Would they pay for sync alone, or does recovery make the offer compelling?
3. What do storage, transfers, retained versions, support and AI reviews cost per active subscriber?
4. Does a one-time desktop purchase appeal to people who would otherwise stay on Free?
