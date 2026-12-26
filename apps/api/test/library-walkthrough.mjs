import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createInterface } from 'node:readline'
const server = fileURLToPath(
	new URL('../../web/.output/server/index.mjs', import.meta.url)
)
const web = spawn(process.execPath, [server], {
	env: {
		...process.env,
		NUXT_API_BASE: process.argv[2],
		NITRO_HOST: '127.0.0.1',
		NITRO_PORT: '0'
	},
	stdio: ['ignore', 'pipe', 'inherit']
})
// Chromium treats favicon requests specially. Serve real responses on loopback.
const icons = createServer((req, res) => {
	if (req.url !== '/favicon.ico') return res.writeHead(404).end()
	res.writeHead(200, { 'content-type': 'image/png' })
	res.end(
		readFileSync(
			new URL('../../web/public/icons/icon-192.png', import.meta.url)
		)
	)
})
icons.listen(0, '127.0.0.1')
await once(icons, 'listening')
const origin = 'http://127.0.0.1:' + icons.address().port
let browser
try {
	const lines = createInterface({ input: web.stdout })
	let baseURL
	for await (const line of lines) {
		const match = line.match(/Listening on (http:\/\/127\.0\.0\.1:\d+)/)
		if (match) {
			baseURL = match[1]
			break
		}
	}
	assert.ok(baseURL, 'Build apps/web before running the Library walkthrough')
	browser = await chromium.launch({
		channel: 'chrome',
		headless: true,
		args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
	})
	const page = await browser.newPage({
		baseURL,
		timezoneId: 'America/New_York',
		viewport: { width: 1440, height: 800 },
		serviceWorkers: 'block'
	})
	page.setDefaultTimeout(10000)

	const resp = await page.request.post('/api/auth/login', {
		data: { username: 'reader', password: 'StudyPass123!' }
	})
	assert.equal(resp.status(), 200)
	await page.goto('/library', { waitUntil: 'domcontentloaded', timeout: 20000 })
	const rows = page.locator('[data-entry]')
	const label = (name) => page.getByLabel(name, { exact: true })
	const btn = (name) => page.getByRole('button', { name, exact: true })
	const count = (n) => page.getByText(n + ' results', { exact: true }).waitFor()
	const search = label('Search Library')
	await count(32)
	await search.fill('Boundary')
	await count(4)
	await label('From').fill('2025-03-09')
	await count(3)
	await label('To').fill('2025-03-09')
	await count(2)
	await label('Topic').selectOption('1')
	await label('Type').selectOption('note')
	await label('Sort order').selectOption('oldest')
	await count(2)
	await rows.first().getByText('Boundary first').waitFor()
	assert.match(await rows.last().innerText(), /Boundary last/)
	await btn('Reset').click()
	await count(32)
	assert.equal(await search.inputValue(), '')
	for (const key of ['From', 'To', 'Type', 'Topic'])
		assert.equal(await label(key).inputValue(), '')
	// Return from a session deep in a sorted list, with filters still active.
	await search.fill('a')
	await label('Topic').selectOption('1')
	await label('Sort order').selectOption('oldest')
	await rows.first().getByText('Boundary before').waitFor()
	const linkedRow = rows.filter({ hasText: 'Contrast note' })
	await linkedRow.scrollIntoViewIfNeeded()
	const list = page.locator('.lib-list')
	const position = await list.evaluate((el) => el.scrollTop)
	assert.ok(position > 0)
	await linkedRow.click()
	await page.getByText('Open session', { exact: false }).click()
	await page.waitForURL('**/sessions/1?from=library')
	await page.locator('a[href="/library"]').last().click()
	await count(32)
	assert.equal(await label('Sort order').inputValue(), 'oldest')
	assert.equal(await label('Topic').inputValue(), '1')
	assert.equal(await search.inputValue(), 'a')
	await page.waitForFunction(
		(offset) => document.querySelector('.lib-list')?.scrollTop === offset,
		position
	)
	await btn('Reset').click()
	await rows.first().getByText('Sample 24', { exact: true }).waitFor()
	await search.fill('Contrast')
	await count(3)
	await search.press('ArrowDown')
	await page.keyboard.press('ArrowDown')
	const focused = await rows.nth(1).getAttribute('data-entry')
	await page.keyboard.press('Enter')
	await page.locator('.lib-reader h2').waitFor()
	await page.keyboard.press('Escape')
	await page.waitForFunction(
		(id) => document.activeElement?.getAttribute('data-entry') === id,
		focused
	)
	for (let i = 0; i < 3; i++) {
		const row = rows.nth(i)
		await row.click()
		await btn('Bookmark entry').click()
		await page
			.locator('[aria-label="Bookmark entry"][aria-pressed=true]')
			.waitFor()
		await page.getByText('Open session', { exact: false }).click()
		await page.waitForURL('**/sessions/*?from=library')
		await page.locator('a[href="/library"]').last().click()
		await count(3)
		assert.equal(await search.inputValue(), 'Contrast')
	}
	await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 })
	await count(32)
	await btn('Bookmarked').click()
	await count(3)
	for (let i = 0; i < 3; i++) {
		await page.locator('.lib-row [aria-pressed=true]').first().click()
		await page
			.getByText(2 - i + (i === 1 ? ' result' : ' results'), { exact: true })
			.waitFor()
	}
	await btn('Reset').click()
	await count(32)
	await search.fill('Sample')
	await count(24)
	await label('Sort order').selectOption('oldest')
	await rows.first().getByText('Sample 1', { exact: true }).waitFor()
	await rows.nth(14).click()
	await btn('Edit note').click()
	await label('Note body').fill('unsaved text')
	page.once('dialog', (dialog) => dialog.dismiss())
	await page.keyboard.press('Escape')
	assert.equal(await label('Note body').inputValue(), 'unsaved text')
	page.once('dialog', (dialog) => dialog.accept())
	await btn('Cancel').click()
	await btn('Back to Library').click()
	await page.waitForFunction(() =>
		document.activeElement?.hasAttribute('data-entry')
	)
	assert.ok(await page.locator('.lib-list').evaluate((el) => el.scrollTop > 0))
	await btn('Reset').click()
	await count(32)
	for (const linked of [true, false]) {
		if (linked) {
			await search.fill('Contrast note')
			await page.getByText('1 result', { exact: true }).waitFor()
			await rows.first().click()
			await btn('Edit note').click()
		} else await btn('New note').click()
		const body = 'Énergie / α\nSecond line ✦'
		await label('Note body').fill(body)
		for (let i = 1; i <= 2; i++) {
			await btn('Add source').click()
			await label('Source URL ' + i).fill(
				i === 1 ? origin + '/paper' : process.argv[2] + '/missing'
			)
		}
		await label('Source title 1').fill('Reference')
		for (const title of ['Draft: A/B', '']) {
			await label('Title (optional)').fill(title)
			await btn('Save note').click()
			await page
				.getByRole('heading', { name: title || 'Énergie / α', exact: true })
				.waitFor()
			const download = page.waitForEvent('download')
			await btn('Download Markdown').click()
			const file = await download
			assert.doesNotMatch(file.suggestedFilename(), /[/:]/)
			assert.equal(
				readFileSync(await file.path(), 'utf8'),
				(title ? '# ' + title + '\n\n' : '') +
					body +
					'\n\n## Sources\n\n- Reference <' +
					origin +
					'/paper>\n- <' +
					process.argv[2] +
					'/missing>'
			)
			if (title) await btn('Edit note').click()
		}
		await btn('Load icons from source sites').click()

		await page.waitForFunction(
			() =>
				document.querySelector('.lib-reader img')?.naturalWidth > 0 &&
				document.querySelectorAll('.lib-reader img')[1]?.hidden
		)
		assert.equal(await page.locator('.lib-reader section a').count(), 2)
		assert.equal(
			await page.getByText('Open session', { exact: false }).count(),
			Number(linked)
		)
		await btn('Back to Library').click()
	}
} finally {
	await browser?.close()
	web.kill()
	icons.close()
}
