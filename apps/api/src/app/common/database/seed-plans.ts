import { DataSource } from 'typeorm'
import { Plan } from '../../modules/plans/entities/plan.entity'
export async function seedPlans(dataSource: DataSource): Promise<void> {
	await dataSource
		.createQueryBuilder()
		.insert()
		.into(Plan)
		.values([
			{
				name: 'growth',
				displayName: 'Growth',
				description: 'Start small and gradually extend your focus.',
				defaultSessionSecs: 600,
				escalationEnabled: true,
				escalationMinSessions: 3,
				escalationStepPercent: 25,
				escalationCeilingSecs: null
			},
			{
				name: 'business',
				displayName: 'Straight to business',
				description: 'Choose your own session length.',
				defaultSessionSecs: null,
				escalationEnabled: false,
				escalationMinSessions: null,
				escalationStepPercent: null,
				escalationCeilingSecs: null
			}
		])
		.orIgnore()
		.updateEntity(false)
		.execute()
}
