# intenti feature flags and subscription entitlements

**Proposal.** Give administrators control over access to features the app already supports. Launch with one free tier and decide what to charge for after observing usage and costs. See the [roadmap](ROADMAP.md) for timing and [monetisation ideas](MONETIZATION.md) for pricing experiments.

## Separate focus preferences from subscription access

Keep the existing [Plan entity](apps/api/src/app/modules/plans/entities/plan.entity.ts) for session duration and progression suggestions. Give subscription plans their own records and account assignments. A change to billing must leave focus settings untouched.

| Control | Question | Example |
| --- | --- | --- |
| Feature flag | Is this feature released to this audience? | Enable shared rooms for invited testers |
| Entitlement | What may this account do? | Join rooms or host them |
| Usage limit | How much can this account use? | 20 AI reviews per month |

Register each supported feature in code with a stable key, description, permitted values, unit, reset period where relevant and default behaviour. The admin panel can change those values without a new client release. New capabilities still require implementation. Keep core local capture, editing, search, backup and export independent of remote flags.

## Admin workflow

1. Create or duplicate a subscription plan. Edit access in a matrix with features as rows and plans as columns. Support toggles, named access levels, numeric allowances and explicit unlimited usage. Distinguish zero from unlimited.
2. Validate the draft against the registry. Preview effective access for a sample account and count users who would gain access, lose it or exceed a new quota.
3. Choose an effective date and whether existing subscribers keep their prior plan version. Publish a versioned change with the administrator, timestamp, reason and before-and-after values.
4. Allow authorised admins to roll back by publishing an earlier configuration as a new version. Archive retired plans without deleting subscription history.
5. Manage global and beta rollouts separately. Support time-limited promotions and individual complimentary grants with an expiry date. Show the reason for each account’s effective access.

### Example configuration for testing

These values illustrate the controls. No paid tier or quota has been approved.

| Capability | Free | Plus | Pro |
| --- | --- | --- | --- |
| Basic sync | Enabled | Enabled | Enabled |
| Hosted storage | 100 MB | 2 GB | 10 GB |
| Version history | 7 days | 30 days | 365 days |
| Advanced analytics | Disabled | Enabled | Enabled |
| AI reviews | 3/month | 20/month | 100/month |
| Shared sessions | Join | Host and join | Host and join |

## How access is resolved

- For a hosted operation, check rollout eligibility first. A global disable takes precedence over plans and grants. Beta membership alone does not grant a paid capability.
- Resolve the account’s assigned plan version, then apply active grants. Use the most generous applicable allowance without stacking grants. Expired grants revert to the plan. Reject unrecognised hosted capabilities by default.
- The API checks access and available quota on every hosted operation. Reserve usage atomically, avoid charging twice for retries and release reservations after failure. Define monthly reset dates and show remaining allowance to the user.
- Clients use the same effective access for display. If the network fails, retain local functionality and show the status of pending operations. Recheck hosted permissions when reconnecting.
- On downgrade, preserve local records and exports. If storage exceeds the new limit, pause new uploads and provide a documented retrieval window for cloud-only files. Do not silently delete existing work.

## Delivery and checks

| Stage | Deliverable | Verify |
| --- | --- | --- |
| v0.5 | Feature registry, global and tester flags | Toggle a beta feature for one group and disable it globally without affecting local work. |
| v0.6–0.9 | Entitlements, quotas and admin plan editor | Test previews, grants, expiry, concurrent quota use, rollback and downgrades. Confirm focus settings stay unchanged. |
| v1.0 | One free plan covering all publicly released features | Verify new and existing accounts receive access without checkout. Test local use offline. |
| v1.x | Usage measurement and pricing experiments | Compare aggregate feature use and service costs without collecting note or reflection content. |
| v2.0, if justified | Payments and paid subscriptions | Test upgrades, cancellations, duplicate payment events and retention of earlier terms before charging users. |
