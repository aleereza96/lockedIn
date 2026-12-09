import type { User } from '../users/entities/user.entity'

export function hasPermissions(
	user: User | undefined,
	permissionSlugs: string[]
): boolean {
	const roles = user?.roles ?? []
	if (roles.some(({ id }) => id === -1)) return true

	const activeSlugs = new Set(
		roles.flatMap((role) =>
			role.permissions
				.filter((permission) => permission.active)
				.map((permission) => permission.slug)
		)
	)
	return permissionSlugs.every((slug) => activeSlugs.has(slug))
}
