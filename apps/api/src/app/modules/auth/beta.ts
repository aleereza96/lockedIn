import { createHash } from 'node:crypto'
import { ForbiddenException } from '@nestjs/common'
import type { EntityManager } from 'typeorm'
import { desktop } from '../../common/database/dialect'
export const inviteDigest = (code: string) =>
	createHash('sha256').update(code).digest('hex')

// Consume in the user creation transaction. A username conflict leaves the code usable.
export async function acceptInvitation(
	manager: EntityManager,
	email: string,
	code?: string
) {
	if (desktop) return
	const required =
		process.env.PRIVATE_BETA === undefined
			? process.env.NODE_ENV === 'production'
			: process.env.PRIVATE_BETA !== 'false'
	if (!required && !code) return
	const invalid = () => new ForbiddenException('A valid invitation is required')
	if (!code) throw invalid()
	const rows = await manager.query(
		`WITH accepted AS (
 UPDATE beta_requests SET accepted_at=now(), invite_digest=NULL
 WHERE email=$1 AND invite_digest=$2 AND expires_at>now() AND accepted_at IS NULL RETURNING id)
 SELECT id FROM accepted`,
		[email, inviteDigest(code)]
	)
	if (!rows.length) throw invalid()
}
