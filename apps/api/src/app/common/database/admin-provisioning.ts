import { DataSource } from 'typeorm'
import { User } from '../../modules/users/entities/user.entity'
import { Role } from '../../modules/roles/role.entity'
import { Permission } from '../../modules/permissions/permission.entity'
export const ADMIN_PERMISSIONS = [
	...['users', 'plans', 'topics', 'roles', 'permissions'].flatMap((domain) =>
		['create', 'read', 'update', 'delete'].map(
			(action) => `admin.${domain}.${action}`
		)
	),
	...['read', 'update', 'delete'].map((action) => `admin.profiles.${action}`),
	...['read', 'update', 'delete'].flatMap((action) => [
		`admin.session.${action}`,
		`admin.reflection.${action}`
	]),
	...['create', 'read', 'update', 'delete'].map(
		(action) => `admin.dumps.${action}`
	),
	'admin.features.read',
	'admin.beta.read',
	'admin.beta.invite',
	'admin.features.update',
	'admin.roles.assign'
]
// Explicit operator action only. No account is created and no public route grants privileges.
export async function provisionAdministrator(
	source: DataSource,
	username: string
): Promise<void> {
	const normalized = username.trim().toLowerCase()
	if (!normalized) throw new Error('An existing username is required')
	await source.transaction(async (manager) => {
		await manager.query('SELECT pg_advisory_xact_lock(48172, 1)')
		const user = await manager.findOne(User, {
			where: { username: normalized },
			loadEagerRelations: false,
			lock: { mode: 'pessimistic_write' }
		})
		if (!user)
			throw new Error(
				'Account not found; register the account before provisioning it'
			)
		await manager
			.createQueryBuilder()
			.insert()
			.into(Permission)
			.values(
				ADMIN_PERMISSIONS.map((slug) => ({
					slug,
					description: slug,
					active: true
				}))
			)
			.orIgnore()
			.execute()
		const permissions = await manager.find(Permission, {
			where: ADMIN_PERMISSIONS.map((slug) => ({ slug }))
		})
		let role = await manager.findOne(Role, {
			where: { name: 'administrator' },
			relations: { permissions: true }
		})
		if (!role)
			role = manager.create(Role, {
				name: 'administrator',
				description: 'Explicitly provisioned application administrator',
				permissions: []
			})
		const merged = new Map(
			[...(role.permissions ?? []), ...permissions].map((permission) => [
				permission.id,
				permission
			])
		)
		role.permissions = [...merged.values()]
		role = await manager.save(Role, role)
		const existing = await manager
			.createQueryBuilder()
			.relation(User, 'roles')
			.of(user.id)
			.loadMany<Role>()
		if (!existing.some((assigned) => assigned.id === role.id))
			await manager
				.createQueryBuilder()
				.relation(User, 'roles')
				.of(user.id)
				.add(role.id)
	})
}
