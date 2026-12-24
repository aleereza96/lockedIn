import { backendTest } from './backend-test'
import { provisionAdministrator } from '../src/app/common/database/admin-provisioning'

describe('hosted feature rollout', () => {
	jest.setTimeout(30000)
	let ctx: Awaited<ReturnType<typeof backendTest>>
	let admin: string, tester: string, other: string
	const key = 'progress.reflection-count'
	const get = (token: string, path: string) =>
		ctx.api().get(path).auth(token, { type: 'bearer' })
	const save = (
		mode: string,
		testers: string[],
		token = admin,
		feature = key
	) =>
		ctx
			.api()
			.put('/admin/features/' + feature)
			.auth(token, { type: 'bearer' })
			.send({ mode, testers })
	const count = (token: string) => get(token, '/features/reflection-count')
	beforeAll(async () => {
		ctx = await backendTest()
		admin = (await ctx.register('release_admin')).token
		const account = await ctx.register('beta_tester')
		tester = account.token
		other = (await ctx.register('other_user')).token
		await provisionAdministrator(ctx.source, 'release_admin')
		await ctx.db
			.exec(`INSERT INTO topics (label,"userId") VALUES ('Study',${account.id});
 INSERT INTO sessions ("topicId","userId",started_at,target_secs,status) VALUES (1,${account.id},now(),600,'completed');
 INSERT INTO reflections ("sessionId","userId",body) VALUES (1,${account.id},'Personal reflection')`)
	})
	afterAll(async () => {
		await ctx.close()
	})
	it('requires authentication and admin permissions and defaults off', async () => {
		await ctx.api().get('/features').expect(401)
		await get(other, '/admin/features').expect(403)
		await save('everyone', [], other).expect(403)
		await count(tester).expect(403)
		expect(
			(await get(admin, '/admin/features').expect(200)).body.payload[0]
		).toMatchObject({ key, mode: 'off', testers: [] })
	})
	it('limits both discovery and use to testers and rejects invalid replacements atomically', async () => {
		await save('testers', ['Beta_Tester', 'beta_tester']).expect(200)
		expect((await get(tester, '/features').expect(200)).body.payload).toEqual({
			[key]: true
		})
		expect((await get(other, '/features').expect(200)).body.payload).toEqual({
			[key]: false
		})
		await count(other).expect(403)
		await save('everyone', ['missing']).expect(400)
		await save('testers', []).expect(400)
		await save('invalid', []).expect(400)
		await save('everyone', [], admin, 'unknown').expect(404)
		await count(other).expect(403)
		expect((await count(tester).expect(200)).body.payload).toEqual({ count: 1 })
	})
	it('applies live global changes without a new login or a cross-account count', async () => {
		await save('off', ['beta_tester']).expect(200)
		await count(tester).expect(403)
		expect(
			(await get(admin, '/admin/features')).body.payload[0].testers
		).toEqual(['beta_tester'])
		await save('everyone', ['beta_tester']).expect(200)
		expect((await count(other).expect(200)).body.payload).toEqual({ count: 0 })
		await save('testers', ['other_user']).expect(200)
		await count(tester).expect(403)
		await count(other).expect(200)
	})
})
