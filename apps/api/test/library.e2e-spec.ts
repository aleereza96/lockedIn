import { backendTest } from './backend-test'
describe('Knowledge library', () => {
	jest.setTimeout(30000)
	let ctx: Awaited<ReturnType<typeof backendTest>>, owner: string, other: string
	const api = () => ctx.api()
	const get = (path = '', token = owner) =>
		api()
			.get('/library' + path)
			.auth(token, { type: 'bearer' })
	const put = (id: string, body: object, token = owner) =>
		api()
			.put('/library/' + id)
			.auth(token, { type: 'bearer' })
			.send(body)
	const create = (body: object) =>
		api().post('/library').auth(owner, { type: 'bearer' }).send(body)
	beforeAll(async () => {
		ctx = await backendTest()
		owner = (await ctx.register('reader')).token
		other = (await ctx.register('outsider')).token
		await ctx.db
			.exec(`INSERT INTO topics ("userId",label) VALUES (1,'Typography'),(2,'Private');
 INSERT INTO sessions ("topicId","userId",status,target_secs,started_at,notes) VALUES (1,1,'completed',600,now(),'Contrast in dark mode');
 INSERT INTO dump_items ("sessionId","userId",type,body) VALUES (1,1,'save','Test contrast'), (1,1,'trash','Contrast secret');
 INSERT INTO reflections ("sessionId","userId",body) VALUES (1,1,'Why contrast?');`)
	})
	afterAll(async () => {
		await ctx.close()
	})
	it('returns all three kinds once, rejects direct access across accounts and keeps bookmarks private', async () => {
		await api().get('/library').expect(401)
		const { items, total, topics } = (await get('?q=CONTRAST').expect(200)).body
			.payload
		expect(total).toBe(3)
		expect(topics).toEqual([{ id: 1, label: 'Typography' }])
		expect(items.map((i) => i.kind).sort()).toEqual([
			'braindump',
			'note',
			'reflection'
		])
		for (const item of items) {
			expect(item.excerpt).toBe('')
			const path = '/' + item.id
			await get(path, other).expect(404)
			await put(item.id + '/bookmark', { saved: true }, other).expect(404)
			await put(item.id + '/bookmark', { saved: true }).expect(200)
		}
		expect((await get('?saved=1')).body.payload.total).toBe(3)
		expect((await get('', other)).body.payload.total).toBe(0)
		await put(items[0].id + '/bookmark', { saved: false }).expect(200)
		expect((await get('?saved=1')).body.payload.total).toBe(2)
	})
	it('edits a session note in place, preserving link IDs and rejecting stale and unsafe writes', async () => {
		const id = (await get('?kind=note')).body.payload.items[0].id
		const old = (await get('/' + id)).body.payload
		const edit = {
			revision: old.revision,
			body: 'Revised body',
			title: 'New title',
			sources: [{ url: 'https://example.org/doc', title: 'Article' }]
		}
		await put(id, edit, other).expect(404)
		const updated = (await put(id, edit).expect(200)).body.payload
		expect(updated.id).toBe(id)
		expect(updated.sessionId).toBe(1)
		expect((await ctx.db.query('SELECT notes FROM sessions')).rows[0]).toEqual({
			notes: edit.body
		})
		await put(id, edit).expect(409)
		await put(id, {
			...edit,
			revision: updated.revision,
			sources: [{ url: 'javascript:alert(1)' }]
		}).expect(400)
		expect((await get('?q=article')).body.payload.total).toBe(1)
		expect((await get('?q=example.org')).body.payload.total).toBe(1)
		const next = (
			await put(id, {
				...edit,
				revision: updated.revision,
				title: ' ',
				sources: [{ ...updated.sources[0], title: 'Changed' }]
			}).expect(200)
		).body.payload
		expect(next.sources[0].id).toBe(updated.sources[0].id)
		expect(next.title).toBeNull()
		await put(id, { ...edit, revision: next.revision, sources: [] }).expect(200)
		expect((await get('?q=example.org')).body.payload.total).toBe(0)
	})
	it('keeps standalone notes independent and supports literal matches, filtered ranges and pagination', async () => {
		await create({ body: ' ', sources: [] }).expect(400)
		await create({ body: 'bad topic', topicId: 2, sources: [] }).expect(404)
		const note = (
			await create({
				body: '# Heading\n' + 'a'.repeat(400) + ' 50%_match',
				sources: []
			}).expect(201)
		).body.payload
		expect(note.sessionId).toBeNull()
		expect(note.topicId).toBeNull()
		expect(
			(await get('?q=50%25_match')).body.payload.items[0].excerpt
		).toContain('50%_match')
		await put(note.id, {
			body: note.body,
			title: 'Independent',
			sources: [],
			revision: note.revision,
			topicId: 1
		}).expect(200)
		expect(
			(await get('?q=independent&kind=note&topic=1')).body.payload.total
		).toBe(1)
		await ctx.db.exec(
			`UPDATE library_notes SET created_at='2025-01-02 00:00:00+00';`
		)
		expect(
			(
				await get(
					'?from=2025-01-02T00:00:00Z&until=2025-01-03T00:00:00Z&q=independent'
				)
			).body.payload.total
		).toBe(1)
		expect(
			(await get('?until=2025-01-02T00:00:00Z&q=independent')).body.payload
				.total
		).toBe(0)
		for (let i = 0; i < 21; i++)
			await create({ body: 'Sample ' + i, sources: [] }).expect(201)
		const list = async (sort: string, page: number) =>
			(
				await get('?q=sample&sort=' + sort + '&page=' + page)
			).body.payload.items.map((i) => i.id)
		const ids = [...(await list('oldest', 1)), ...(await list('oldest', 2))]
		expect(new Set(ids).size).toBe(21)
		expect(ids.reverse()).toEqual([
			...(await list('newest', 1)),
			...(await list('newest', 2))
		])
		expect(
			(await ctx.db.query('SELECT count(*)::int AS n FROM sessions')).rows
		).toEqual([{ n: 1 }])
	})
	it('keeps standalone sources private and restores the heading after clearing the title', async () => {
		const body = '# Margin notes\nCheck line lengths.'
		const sources = [
			{ url: 'https://example.com/private' },
			{ url: 'http://example.org/two' }
		]
		const note = (await create({ title: 'Layout', body, sources }).expect(201))
			.body.payload
		expect(note.sources).toHaveLength(2)
		expect((await get('?q=example.com', other)).body.payload.total).toBe(0)
		const updated = (
			await put(note.id, {
				title: '',
				body,
				revision: note.revision,
				sources: [{ ...note.sources[1], title: 'Spacing' }]
			}).expect(200)
		).body.payload
		expect(updated.body).toBe(body)
		expect(updated.sources[0].id).toBe(note.sources[1].id)
		expect((await get('?q=example.com')).body.payload.total).toBe(0)
		expect((await get('?q=spacing')).body.payload.items[0]).toMatchObject({
			heading: 'Margin notes',
			excerpt: 'Check line lengths.'
		})
	})
	it('orders a mixed timeline across pages even when timestamps tie', async () => {
		await ctx.db.exec(`
 INSERT INTO topics ("userId",label) VALUES (1,'Timeline');
 INSERT INTO sessions ("userId","topicId",status,target_secs,started_at,created_at,notes)
 SELECT 1,3,'completed',600,now(),'2025-03-09 05:00:00+00','Timeline note '||n FROM generate_series(1,8) n;
 INSERT INTO dump_items ("sessionId","userId",type,body,created_at)
 SELECT id,1,'save','Timeline thought '||id,'2025-03-10 03:59:59.999+00' FROM sessions WHERE "topicId"=3;
 INSERT INTO reflections ("sessionId","userId",body,created_at)
 SELECT id,1,'Timeline reflection '||id,'2025-03-10 04:00:00+00' FROM sessions WHERE "topicId"=3;
 INSERT INTO library_notes(sync_id,owner_id,body,created_at)
 VALUES(gen_random_uuid(),1,'Timeline standalone','2025-03-09 04:59:59.999+00');`)
		const timeline = async (params: string) =>
			(await get('?q=Timeline&' + params).expect(200)).body.payload
		const pages = async (sort: string) => {
			const first = await timeline('sort=' + sort)
			const second = await timeline('sort=' + sort + '&page=2')
			expect(first.total).toBe(25)
			expect(first.items).toHaveLength(20)
			expect(second.items).toHaveLength(5)
			return [...first.items, ...second.items].map((i) => i.id)
		}
		const ids = await pages('oldest')
		expect(new Set(ids).size).toBe(25)
		expect(await pages('newest')).toEqual(ids.reverse())
		const span = 'from=2025-03-09T05:00:00Z&until=2025-03-10T04:00:00Z'
		expect((await timeline(span)).total).toBe(16)
		expect((await timeline('topic=3')).total).toBe(24)
		expect((await timeline('kind=reflection')).total).toBe(8)
		expect((await timeline(span + '&topic=3&kind=braindump')).total).toBe(8)
		expect((await timeline(span + '&topic=3&kind=reflection')).total).toBe(0)
		expect((await get('?q=Timeline', other)).body.payload.total).toBe(0)
	})
})
