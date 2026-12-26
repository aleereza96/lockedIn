import { ConfigService } from '@nestjs/config'
import { AuthMailService } from './auth-mail.service'
import { ServiceUnavailableException } from '@nestjs/common'
describe('Account mail transport', () => {
	const original = global.fetch
	afterEach(() => {
		global.fetch = original
	})
	const service = (extra = {}) =>
		new AuthMailService(
			new ConfigService({
				RESEND_API_KEY: 'test-key',
				AUTH_MAIL_FROM: 'intenti <test@example.com>',
				AUTH_PUBLIC_WEB_URL: 'https://app.example.com',
				app: { env: 'production' },
				...extra
			})
		)
	it('fails before sending with missing or unsafe deployment configuration', async () => {
		const send = jest.fn()
		global.fetch = send
		for (const extra of [
			{ RESEND_API_KEY: '' },
			{ AUTH_PUBLIC_WEB_URL: 'http://app.example.com' },
			{ AUTH_PUBLIC_WEB_URL: 'https://name:pass@example.com' },
			{ AUTH_PUBLIC_WEB_URL: 'https://example.com/path' },
			{ AUTH_PUBLIC_WEB_URL: 'https://example.com?redirect=bad' }
		]) {
			await expect(
				service(extra).send(
					'person@example.com',
					'reset',
					'a'.repeat(64),
					'test-id'
				)
			).rejects.toBeInstanceOf(ServiceUnavailableException)
		}
		expect(send).not.toHaveBeenCalled()
	})
	it('sends a bounded HTTPS request with idempotency, a configured sender and a fragment link', async () => {
		const send = jest.fn().mockResolvedValue({ ok: true })
		global.fetch = send
		const token = 'b'.repeat(64)
		await service().send('person@example.com', 'reset', token, 'auth/test-hash')
		expect(send).toHaveBeenCalledTimes(1)
		const [url, request] = send.mock.calls[0] as [string, RequestInit]
		expect(url).toBe('https://api.resend.com/emails')
		expect(request.headers).toEqual({
			Authorization: 'Bearer test-key',
			'Content-Type': 'application/json',
			'Idempotency-Key': 'auth/test-hash'
		})
		const body = JSON.parse(request.body as string) as {
			from: string
			to: string[]
			subject: string
			text: string
		}
		expect(body.from).toBe('intenti <test@example.com>')
		expect(body.subject).toBe('Reset your intenti password')
		expect(body.to).toEqual(['person@example.com'])
		expect(body.text).toContain(
			`https://app.example.com/auth/reset-password#token=${token}`
		)
		expect(request.signal).toBeInstanceOf(AbortSignal)
	})
	it('hides provider details and credentials on delivery errors', async () => {
		for (const send of [
			jest.fn().mockResolvedValue({ ok: false }),
			jest.fn().mockRejectedValue(new Error('secret provider body'))
		]) {
			global.fetch = send
			await expect(
				service().send('person@example.com', 'verify', 'c'.repeat(64), 'id')
			).rejects.toThrow('Account email delivery is temporarily unavailable')
		}
	})
})
