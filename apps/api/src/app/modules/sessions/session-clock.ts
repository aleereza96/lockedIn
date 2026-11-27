import { Injectable } from '@nestjs/common'
@Injectable()
export class SessionClock {
	now(): Date {
		return new Date()
	}
}
export const PAUSE_TIMEOUT_MS = 30 * 60 * 1000
