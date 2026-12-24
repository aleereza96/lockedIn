import { createLibraryRepository } from "./library.repository"
import { createFeaturesRepository } from './features.repository'
import type { ApiClient } from '../utils/api/client'
import { createAuthRepository } from './auth.repository'
import { createPlansRepository } from './plans.repository'
import { createSessionsRepository } from './sessions.repository'
import { createDumpsRepository } from './dumps.repository'
import { createReflectionsRepository } from './reflections.repository'
import { createProfileRepository } from './profile.repository'
import { createProgressionRepository } from './progression.repository'
import { createSettingsRepository } from './settings.repository'
import { createTopicsRepository } from './topics.repository'
import { createEdgesRepository } from './edges.repository'

export function createRepositories(api: ApiClient) {
  return {
    library: createLibraryRepository(api),
    features: createFeaturesRepository(api),
    auth: createAuthRepository(api),
    plans: createPlansRepository(api),
    sessions: createSessionsRepository(api),
    dumps: createDumpsRepository(api),
    reflections: createReflectionsRepository(api),
    profile: createProfileRepository(api),
    progression: createProgressionRepository(api),
    settings: createSettingsRepository(api),
    topics: createTopicsRepository(api),
    edges: createEdgesRepository(api),
  }
}
export type Repositories = ReturnType<typeof createRepositories>
