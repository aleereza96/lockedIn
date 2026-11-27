import source from './data-source'
import { provisionAdministrator } from './admin-provisioning'
async function run() {
	const username = process.env.BOOTSTRAP_ADMIN_USERNAME
	if (!username)
		throw new Error(
			'BOOTSTRAP_ADMIN_USERNAME must name an existing registered account'
		)
	await source.initialize()
	try {
		await provisionAdministrator(source, username)
		console.log(
			'Administrator role provisioned. Existing disabled permissions were preserved.'
		)
	} finally {
		await source.destroy()
	}
}
run().catch((error: unknown) => {
	console.error(
		error instanceof Error &&
			error.message.startsWith('BOOTSTRAP_ADMIN_USERNAME')
			? error.message
			: 'Administrator provisioning failed; check the account, database and migrations.'
	)
	process.exitCode = 1
})
