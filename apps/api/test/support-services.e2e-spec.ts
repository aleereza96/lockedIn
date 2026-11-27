import { backendTest } from './backend-test'
import { User } from '../src/app/modules/users/entities/user.entity'
import { Role } from '../src/app/modules/roles/role.entity'
import { Permission } from '../src/app/modules/permissions/permission.entity'
import {
	ADMIN_PERMISSIONS,
	provisionAdministrator
} from '../src/app/common/database/admin-provisioning'
describe('Profiles, roles, permissions and admin provisioning', () => {
	jest.setTimeout(30000)
	let ctx: Awaited<ReturnType<typeof backendTest>>,
		admin: { id: number; token: string },
		other: { id: number; token: string },
		profileId: number,
		otherProfile: number,
		permissionId: number,
		roleId: number
	beforeAll(async () => {
		ctx = await backendTest()
		admin = await ctx.register('support_admin')
		other = await ctx.register('support_other')
		profileId = (
			await ctx.source.getRepository(User).findOneByOrFail({ id: admin.id })
		).profileId!
		otherProfile = (
			await ctx.source.getRepository(User).findOneByOrFail({ id: other.id })
		).profileId!
	})
	afterAll(async () => {
		if (ctx) await ctx.close()
	})
	it('isolates profile reads and edits and validates DTO fields', async () => {
		await ctx
			.api()
			.get('/profile/me')
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		await ctx
			.api()
			.get(`/profile/${otherProfile}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(404)
		await ctx
			.api()
			.put(`/profile/${otherProfile}`)
			.auth(admin.token, { type: 'bearer' })
			.send({ firstName: 'Wrong' })
			.expect(404)
		await ctx
			.api()
			.put(`/profile/${profileId}`)
			.auth(admin.token, { type: 'bearer' })
			.send({ firstName: 'Learner', email: 'contact@example.com' })
			.expect(200)
		await ctx
			.api()
			.put(`/profile/${profileId}`)
			.auth(admin.token, { type: 'bearer' })
			.send({ email: 'bad' })
			.expect(400)
		await ctx
			.api()
			.put(`/profile/${profileId}`)
			.auth(admin.token, { type: 'bearer' })
			.send({ userId: other.id })
			.expect(400)
		expect(
			(await ctx.source.getRepository(User).findOneByOrFail({ id: admin.id }))
				.email
		).toBe('support_admin@example.com')
	})
	it('requires active grants and bootstraps an existing account idempotently', async () => {
		await ctx
			.api()
			.get('/admin/permission')
			.auth(admin.token, { type: 'bearer' })
			.expect(403)
		await ctx
			.api()
			.get('/admin/role')
			.auth(admin.token, { type: 'bearer' })
			.expect(403)
		await expect(provisionAdministrator(ctx.source, 'missing')).rejects.toThrow(
			'Account not found'
		)
		await provisionAdministrator(ctx.source, 'support_admin')
		await provisionAdministrator(ctx.source, ' SUPPORT_ADMIN ')
		expect(
			await ctx.source.getRepository(Role).countBy({ name: 'administrator' })
		).toBe(1)
		expect(await ctx.source.getRepository(Permission).count()).toBe(
			ADMIN_PERMISSIONS.length
		)
		const rows = await ctx.source
			.createQueryBuilder()
			.relation(User, 'roles')
			.of(admin.id)
			.loadMany<Role>()
		expect(rows).toHaveLength(1)
		await ctx
			.api()
			.get('/admin/permission')
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
	})
	it('provides permission CRUD, duplicate conflicts, active filtering and safe sorts', async () => {
		const made = await ctx
			.api()
			.post('/admin/permission')
			.auth(admin.token, { type: 'bearer' })
			.send({ slug: 'custom.study', description: 'Custom', active: false })
			.expect(201)
		permissionId = Number(made.body.payload.id)
		await ctx
			.api()
			.post('/admin/permission')
			.auth(admin.token, { type: 'bearer' })
			.send({ slug: 'custom.study', description: 'Custom' })
			.expect(409)
		await ctx
			.api()
			.get('/admin/permission?sortBy=password')
			.auth(admin.token, { type: 'bearer' })
			.expect(400)
		await ctx
			.api()
			.get('/admin/permission?active=maybe')
			.auth(admin.token, { type: 'bearer' })
			.expect(400)
		const list = await ctx
			.api()
			.get('/admin/permission?keyword=custom.study&active=false')
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		expect(list.body.payload.count).toBe(1)
		await ctx
			.api()
			.put(`/admin/permission/${permissionId}`)
			.auth(admin.token, { type: 'bearer' })
			.send({ active: true })
			.expect(200)
		await ctx
			.api()
			.get(`/admin/permission/${permissionId}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
	})
	it('validates role permissions and includes actual grants in role responses', async () => {
		await ctx
			.api()
			.post('/admin/role')
			.auth(admin.token, { type: 'bearer' })
			.send({ name: 'Invalid', permissions: [999999] })
			.expect(404)
		await ctx
			.api()
			.post('/admin/role')
			.auth(admin.token, { type: 'bearer' })
			.send({ name: 'Invalid', permissions: [permissionId, permissionId] })
			.expect(400)
		const made = await ctx
			.api()
			.post('/admin/role')
			.auth(admin.token, { type: 'bearer' })
			.send({ name: 'Study role', permissions: [String(permissionId)] })
			.expect(201)
		roleId = Number(made.body.payload.id)
		expect(made.body.payload.permissions).toHaveLength(1)
		await ctx
			.api()
			.put(`/admin/role/${roleId}`)
			.auth(admin.token, { type: 'bearer' })
			.send({ description: 'Updated role' })
			.expect(200)
		const read = await ctx
			.api()
			.get(`/admin/role/${roleId}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		expect(read.body.payload.permissions).toHaveLength(1)
		await ctx
			.api()
			.delete(`/admin/permission/${permissionId}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(409)
	})
	it('assigns and revokes roles idempotently and protects assigned role deletion', async () => {
		await ctx
			.api()
			.put(`/admin/role/${roleId}/users/${other.id}`)
			.auth(other.token, { type: 'bearer' })
			.expect(403)
		await ctx
			.api()
			.put(`/admin/role/${roleId}/users/${other.id}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		await ctx
			.api()
			.put(`/admin/role/${roleId}/users/${other.id}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		expect(
			await ctx.source
				.createQueryBuilder()
				.relation(User, 'roles')
				.of(other.id)
				.loadMany<Role>()
		).toHaveLength(1)
		await ctx
			.api()
			.delete(`/admin/role/${roleId}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(409)
		await ctx
			.api()
			.delete(`/admin/role/${roleId}/users/${other.id}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		await ctx
			.api()
			.delete(`/admin/role/${roleId}/users/${other.id}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		await ctx
			.api()
			.delete(`/admin/role/${roleId}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		await ctx
			.api()
			.delete(`/admin/permission/${permissionId}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
	})
	it('gates admin profile changes and preserves disabled permissions across bootstrap', async () => {
		await ctx
			.api()
			.get(`/admin/profile/${profileId}`)
			.auth(other.token, { type: 'bearer' })
			.expect(403)
		await ctx
			.api()
			.put(`/admin/profile/${otherProfile}`)
			.auth(admin.token, { type: 'bearer' })
			.send({ lastName: 'Updated' })
			.expect(200)
		await ctx
			.api()
			.get(`/admin/profile/${otherProfile}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		const permission = await ctx.source
			.getRepository(Permission)
			.findOneByOrFail({ slug: 'admin.profiles.delete' })
		await ctx.source
			.getRepository(Permission)
			.update(permission.id, { active: false })
		await provisionAdministrator(ctx.source, 'support_admin')
		await ctx
			.api()
			.delete(`/admin/profile/${otherProfile}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(403)
		await ctx.source
			.getRepository(Permission)
			.update(permission.id, { active: true })
		await ctx
			.api()
			.delete(`/admin/profile/${otherProfile}`)
			.auth(admin.token, { type: 'bearer' })
			.expect(200)
		expect(
			(await ctx.source.getRepository(User).findOneByOrFail({ id: other.id }))
				.profileId
		).toBeNull()
		await ctx
			.api()
			.put('/profile/me')
			.auth(other.token, { type: 'bearer' })
			.send({ firstName: 'Restored' })
			.expect(200)
		expect(
			(await ctx.source.getRepository(User).findOneByOrFail({ id: other.id }))
				.profileId
		).not.toBeNull()
	})
})
