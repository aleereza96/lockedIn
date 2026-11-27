import dataSource from './data-source'
import { seedPlans } from './seed-plans'
async function run() {
	await dataSource.initialize()
	try {
		await seedPlans(dataSource)
	} finally {
		await dataSource.destroy()
	}
}
run().catch(() => {
	console.error(
		'Plan seed failed; check database configuration and migrations.'
	)
	process.exitCode = 1
})
