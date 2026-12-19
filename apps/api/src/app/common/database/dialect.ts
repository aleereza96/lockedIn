// Decorator metadata is evaluated once, before Nest creates the data source.
export const desktop = process.env.LOCKEDIN_DESKTOP === '1'
export const timestamp = desktop ? 'datetime' : 'timestamp with time zone'
export const enumType = desktop ? 'simple-enum' : 'enum'
export const searchOperator = desktop ? 'LIKE' : 'ILIKE'
// The desktop bridge serializes requests on SQLite's single connection.
export const writeLock = desktop
	? undefined
	: { mode: 'pessimistic_write' as const }
export const readLock = desktop
	? undefined
	: { mode: 'pessimistic_read' as const }
export function uniqueViolation(code?: string) {
	return code === '23505' || code === 'SQLITE_CONSTRAINT_UNIQUE'
}
