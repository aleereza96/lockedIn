# Admin panel delivery plan

1. Establish the standalone Node.js app with a same-origin API proxy, sign-in, and navigation driven by API permissions.
2. Add Plans and Topics for managing focus plans and user-owned topic records.
3. Add Users and Access for account lookup, role assignments, and inspection of role permissions.
4. Verify the standalone app and document local use and the v1 scope.

Existing API guards enforce permissions on every request. Sessions, reflections, and dumps stay outside v1. The Users detail response includes the profile identifier and assigned roles according to the corresponding read permissions.
