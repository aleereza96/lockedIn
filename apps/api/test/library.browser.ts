import { seedPlans } from '../src/app/common/database/seed-plans'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { backendTest } from './backend-test'

it('exercises Library navigation and downloads against the production web build', async () => {
	const ctx = await backendTest(undefined, '/api')
	try {
		await seedPlans(ctx.source)
		const { token } = await ctx.register('reader')
		await ctx
			.api()
			.post('/api/plans/1')
			.auth(token, { type: 'bearer' })
			.send({})
			.expect(201)
		await ctx.db
			.exec(`INSERT INTO topics ("userId",label) VALUES (1,'Typography');
 INSERT INTO sessions ("topicId","userId",status,target_secs,started_at,notes) VALUES
 (1,1,'completed',600,now(),'Contrast note'),
 (1,1,'completed',600,now(),'Another session');
 INSERT INTO dump_items ("sessionId","userId",type,body) VALUES (2,1,'save','Contrast thought');
 INSERT INTO reflections ("sessionId","userId",body) VALUES (1,1,'Contrast reflection');
 INSERT INTO library_notes(sync_id,owner_id,body,created_at,topic_id)
 SELECT gen_random_uuid(),1,'Sample '||i,now()+(i-10)*interval '1 minute',1 FROM generate_series(1,24) i;
 INSERT INTO library_notes(sync_id,owner_id,body,created_at,topic_id) VALUES
 (gen_random_uuid(),1,'Boundary before','2025-03-09 04:59:59.999+00',1),
 (gen_random_uuid(),1,'Boundary first','2025-03-09 05:00:00+00',1),
 (gen_random_uuid(),1,'Boundary last','2025-03-10 03:59:59.999+00',1),
 (gen_random_uuid(),1,'Boundary after','2025-03-10 04:00:00+00',1);`)
		await ctx.app.listen(0, '127.0.0.1')
		const child = spawn(
			process.execPath,
			[join(__dirname, 'library-walkthrough.mjs'), await ctx.app.getUrl()],
			{ stdio: 'inherit', timeout: 85000 }
		)
		await new Promise<void>((resolve, reject) => {
			child.on('error', reject)
			child.on('exit', (code) =>
				code === 0 ? resolve() : reject(Error('Library walkthrough failed'))
			)
		})
	} finally {
		await ctx.close()
	}
}, 100000)
