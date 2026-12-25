import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
@Injectable()
export class AuthMailService {
	constructor(private readonly config: ConfigService) {}
	configuration() {
		const apiKey = this.config.get<string>('RESEND_API_KEY'),
			from = this.config.get<string>('AUTH_MAIL_FROM'),
			base = this.config.get<string>('AUTH_PUBLIC_WEB_URL')
		if (!apiKey || !from || !base)
			throw new ServiceUnavailableException('Account email is not configured')
		let url: URL
		try {
			url = new URL(base)
		} catch {
			throw new ServiceUnavailableException('Account email is not configured')
		}
		if (
			(url.protocol !== 'https:' &&
				!(
					this.config.get<string>('app.env') !== 'production' &&
					['localhost', '127.0.0.1'].includes(url.hostname) &&
					url.protocol === 'http:'
				)) ||
			url.username ||
			url.password ||
			url.search ||
			url.hash ||
			url.pathname !== '/'
		)
			throw new ServiceUnavailableException('Account email is not configured')
		return { apiKey, from, origin: url.origin }
	}
	async send(
		email: string,
		purpose: 'reset' | 'verify' | 'invite',
		token: string,
		id: string
	) {
		const { apiKey, from, origin } = this.configuration()
		// Fragment keeps the bearer action token out of proxy/server access logs.
		const link = `${origin}/auth/${purpose === 'reset' ? 'reset-password' : 'verify-email'}#token=${token}`
		const subject =
			purpose === 'invite'
				? 'Your private beta invitation to intenti'
				: purpose === 'reset'
					? 'Reset your lockedIn password'
					: 'Verify your lockedIn email'
		const text =
			purpose === 'invite'
				? `Welcome to intenti. Create your account at ${origin}/auth/register using this email address and the invitation code below. The code expires in seven days and can be used once.\n\n${token}\n\nIf you did not request access, ignore this message.`
				: `${subject}\n\n${link}\n\nThis single-use link expires in ${purpose === 'reset' ? '30 minutes' : '24 hours'}. If you did not request this, ignore this email.`
		try {
			const result = await fetch('https://api.resend.com/emails', {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${apiKey}`,
					'Content-Type': 'application/json',
					'Idempotency-Key': id
				},
				body: JSON.stringify({ from, to: [email], subject, text }),
				signal: AbortSignal.timeout(8000)
			})
			if (!result.ok) throw new Error('mail failure')
		} catch {
			throw new ServiceUnavailableException(
				'Account email delivery is temporarily unavailable'
			)
		}
	}
}
