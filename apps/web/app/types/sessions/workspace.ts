import type { InjectionKey } from 'vue'
import type { useSessionStart } from '../../composables/sessions/useSessionStart'
import type { useSessionWorkspace } from '../../composables/sessions/useSessionWorkspace'
export type ReturnTypeSessionStart = ReturnType<typeof useSessionStart>
export type SessionWorkspace = ReturnType<typeof useSessionWorkspace>
export const sessionWorkspaceKey: InjectionKey<SessionWorkspace> = Symbol('session-workspace')
