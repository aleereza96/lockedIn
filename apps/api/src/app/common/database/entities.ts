import { ProgressionSettings } from '../../modules/progression/progression-settings.entity'
import { User } from '../../modules/users/entities/user.entity'
import { Profile } from '../../modules/profile/profile.entity'
import { Role } from '../../modules/roles/role.entity'
import { Permission } from '../../modules/permissions/permission.entity'
import { Plan } from '../../modules/plans/entities/plan.entity'
import { Topic } from '../../modules/topics/entities/topic.entity'
import { Edge } from '../../modules/edges/entities/edge.entity'
import { Session } from '../../modules/sessions/entities/session.entity'
import { SessionPause } from '../../modules/session-pauses/entities/session-pause.entity'
import { Reflection } from '../../modules/reflections/entities/reflection.entity'
import { DumpItem } from '../../modules/dumps/entities/dump.entity'
export const entities = [
	ProgressionSettings,
	User,
	Profile,
	Role,
	Permission,
	Plan,
	Topic,
	Edge,
	Session,
	SessionPause,
	Reflection,
	DumpItem
]
