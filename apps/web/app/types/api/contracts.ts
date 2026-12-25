/** Wire contracts match the public Nest API. Dates stay ISO strings across SSR. */
export type ISODateString = string
export type FocusRating = 0 | 1 | 2
export interface ApiEnvelope<T> { payload: T; timestamp: number }
export interface Page<T> { content: T[]; count: number; totalPages: number; currentPage: number }
export interface PaginationQuery { page?: number; limit?: number; keyword?: string; sortBy?: string; sortOrder?: 'ASC' | 'DESC' }
export interface PlanDto { id: number; name: string; displayName: string; description: string; defaultSessionSecs: number | null; escalationEnabled: boolean }
export interface UserDto { id: string; username: string; email: string; emailVerifiedAt?: ISODateString | null; plan: PlanDto | null; avgSessionSecs: number; totalSessions: number }
/** Browser auth response intentionally excludes the upstream bearer token. */
export interface AuthDto { user: UserDto; permissions: string[] }
export interface LoginInput { username: string; password: string }
export interface RegisterInput extends LoginInput { email: string; confirmPassword: string; invitation?: string }
export interface TopicInput { label: string; color?: string | null; parentId?: number | null }
export interface TopicDto { id: number; label: string; color: string | null; parentId: number | null; sessionCount: number; totalFocusSecs: number; lastStudiedAt: ISODateString | null; latestReflectionSnippet: string | null; createdAt: ISODateString }
export interface EdgeInput { fromTopicId: number; toTopicId: number }
export interface EdgeDto extends EdgeInput { id: number; createdAt: ISODateString; updatedAt: ISODateString }
export interface SessionPauseDto { id: number; sessionId: number; pausedAt: ISODateString; resumedAt: ISODateString | null; durationSecs: number | null; createdAt: ISODateString; updatedAt: ISODateString }
export interface SessionDto { id: number; topicId: number; startedAt: ISODateString; endedAt: ISODateString | null; durationSecs: number; netFocusSecs: number; targetSecs: number; hitGoal: boolean; status: 'active' | 'completed' | 'saved'; isPaused: boolean; autoClosedAt: ISODateString | null; notes: string | null; focusRating: FocusRating | null; pauses: SessionPauseDto[]; createdAt: ISODateString }
export interface StartSessionInput { topicId: number; targetSecs?: number }
export interface SessionActionInput { sessionId: number }
export interface StopSessionInput extends SessionActionInput { notes?: string }
export interface SessionNotesInput extends SessionActionInput { notes: string }
export interface SavedDumpDto { id: number; sessionId: number; body: string; type: 'save'; createdAt: ISODateString }
export interface SessionDumpDto { sessionId: number; items: SavedDumpDto[] }
export interface CreateDumpInput { sessionId: number; body: string; type: 'save' | 'trash' }
export interface ReflectionDto { id: number; sessionId: number; body: string; focusRating: FocusRating | null; createdAt: ISODateString; updatedAt: ISODateString }
export interface CreateReflectionInput { sessionId: number; body: string; focusRating?: FocusRating }
export interface UpdateReflectionInput { body?: string; focusRating?: FocusRating }
export interface ProfileDto { id: string; firstName: string; lastName: string; email: string | null; avatar: string }
export interface UpdateProfileInput { firstName?: string; lastName?: string; email?: string; avatar?: string }
export interface ProgressionSettingsDto { enabled: boolean; override: boolean | null }
export interface UpdateProgressionSettingsInput { escalationEnabled: boolean | null }
export interface ProgressionSuggestionDto { eligible: boolean; suggestedTargetSecs: number | null; currentAverageSecs: number; currentTargetSecs: number | null; reason: string }

export interface ActivityDto {
  timeZone: string
  from: string
  through: string
  seconds: number[]
  unfinished?: number[]
}
