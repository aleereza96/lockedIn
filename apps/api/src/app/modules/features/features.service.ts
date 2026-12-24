import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, In } from 'typeorm'
import { desktop } from '../../common/database/dialect'
import { User } from '../users/entities/user.entity'
import {
	enabled,
	registry,
	modes,
	type Mode,
	type FeatureKey
} from './registry'

@Injectable()
export class FeaturesService {
	constructor(private readonly source: DataSource) {}

	async forUser(userId: number): Promise<Record<string, boolean>> {
		// Local accounts never contact the hosted service or depend on rollout tables.
		if (desktop) return {}
		const rows: { flag_key: string; mode: Mode; tester: boolean }[] =
			await this.source.query(
				`SELECT f.flag_key, f.mode, t.user_id IS NOT NULL AS tester
    FROM feature_flags f LEFT JOIN feature_testers t
    ON t.flag_key=f.flag_key AND t.user_id=$1`,
				[userId]
			)
		return Object.fromEntries(
			registry.map(({ key }) => {
				const row = rows.find((item) => item.flag_key === key)
				return [key, enabled(key, row?.mode, row?.tester === true)]
			})
		)
	}

	async requireEnabled(userId: number, key: FeatureKey) {
		if ((await this.forUser(userId))[key] !== true)
			throw new ForbiddenException()
	}

	async list() {
		if (desktop) throw new NotFoundException()
		const rows: { flag_key: string; mode: Mode; testers: string[] }[] =
			await this.source.query(
				`SELECT f.flag_key, f.mode,
     COALESCE(json_agg(u.username ORDER BY u.username) FILTER (WHERE u.id IS NOT NULL), '[]') AS testers
    FROM feature_flags f LEFT JOIN feature_testers t ON t.flag_key=f.flag_key
    LEFT JOIN users u ON u.id=t.user_id GROUP BY f.flag_key`
			)
		return registry.map((feature) => {
			const saved = rows.find((row) => row.flag_key === feature.key)
			return {
				...feature,
				modes,
				mode: saved?.mode ?? feature.defaultMode,
				testers: saved?.testers ?? []
			}
		})
	}

	async update(key: string, mode: Mode, testers: string[]) {
		if (desktop || !registry.some((feature) => feature.key === key))
			throw new NotFoundException()
		const names = [...new Set(testers.map((name) => name.trim().toLowerCase()))]
		if (mode === 'testers' && !names.length)
			throw new BadRequestException('Select at least one tester.')
		await this.source.transaction(async (manager) => {
			// Serialize membership replacement per flag, including the first save.
			await manager.query(
				`INSERT INTO feature_flags(flag_key,mode) VALUES ($1,$2)
     ON CONFLICT(flag_key) DO UPDATE SET mode=excluded.mode`,
				[key, mode]
			)
			const users = names.length
				? await manager.find(User, {
						where: { username: In(names) },
						select: { id: true },
						loadEagerRelations: false
					})
				: []
			if (users.length !== names.length)
				throw new BadRequestException('Check the tester usernames.')
			await manager.query('DELETE FROM feature_testers WHERE flag_key=$1', [
				key
			])
			if (users.length)
				await manager.query(
					'INSERT INTO feature_testers(flag_key,user_id) SELECT $1, unnest($2::int[])',
					[key, users.map((user) => user.id)]
				)
		})
		return true
	}
}
