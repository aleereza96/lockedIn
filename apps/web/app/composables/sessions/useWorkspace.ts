import { sessionWorkspaceKey } from '../../types/sessions/workspace'
export function useWorkspace() {
  const workspace = inject(sessionWorkspaceKey)
  if (!workspace) throw new Error('Session workspace is missing')
  return workspace
}
