/** Domain aliases are explicit while wire and UI models have identical shapes.
 * Introduce mappings in repositories when a feature needs a different model.
 * Never parse dates into Date objects in shared state (SSR serialization).
 */
export type {
  UserDto as User,
  PlanDto as Plan,
  TopicDto as Topic,
  EdgeDto as Edge,
  SessionDto as Session,
  SessionPauseDto as SessionPause,
  SessionDumpDto as SessionDump,
  SavedDumpDto as SavedDump,
  ReflectionDto as Reflection,
  ProfileDto as Profile,
  ProgressionSettingsDto as ProgressionSettings,
  ProgressionSuggestionDto as ProgressionSuggestion,
  FocusRating,
} from '../api/contracts'
