import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { createHash, randomUUID } from 'node:crypto'
import { DataSource, EntityManager } from 'typeorm'
import { desktop } from '../../common/database/dialect'
import type { Filters, Note } from './library.module'

interface Entry {
	id: string
	kind: string
	title: string | null
	body: string
	created: Date | string
	session: number | null
	duration: number | null
	topic: number | null
	label: string | null
	bookmarked: number
}
interface Link {
	id: string
	title: string | null
	url: string
}
const pageSize = 20
// All four branches share an owner constraint, including child and parent records.
const entries = `WITH entries(id,kind,title,body,created,session,duration,topic,owner) AS (
 SELECT sync_id,'note',title,body,created_at,NULL,NULL,topic_id,owner_id FROM library_notes WHERE deleted_at IS NULL
 UNION ALL SELECT note_sync_id,'note',note_title,notes,created_at,id,net_focus_secs,"topicId","userId" FROM sessions
 WHERE deleted_at IS NULL AND note_deleted_at IS NULL AND trim(notes)<>''
 UNION ALL SELECT d.sync_id,'braindump',NULL,d.body,d.created_at,s.id,s.net_focus_secs,s."topicId",s."userId"
 FROM dump_items d JOIN sessions s ON s.id=d."sessionId" AND s."userId"=d."userId"
 WHERE d.type='save' AND d.deleted_at IS NULL AND s.deleted_at IS NULL
 UNION ALL SELECT r.sync_id,'reflection',NULL,r.body,r.created_at,s.id,s.net_focus_secs,s."topicId",s."userId"
 FROM reflections r JOIN sessions s ON s.id=r."sessionId" AND s."userId"=r."userId"
 WHERE r.deleted_at IS NULL AND s.deleted_at IS NULL
) SELECT e.*,t.label, CASE WHEN b.sync_id IS NULL THEN 0 ELSE 1 END AS bookmarked
 FROM entries e LEFT JOIN topics t ON t.id=e.topic AND t."userId"=e.owner
 LEFT JOIN library_bookmarks b ON b.owner_id=e.owner AND b.entry_id=e.id AND b.deleted_at IS NULL
 WHERE e.owner=? AND (e.topic IS NULL OR t.id IS NOT NULL)`

function query<T>(manager: EntityManager, sql: string, args: unknown[]) {
	let i = 0
	return manager.query<T[]>(
		desktop ? sql : sql.replace(/\?/g, () => '$' + ++i),
		args
	)
}
function iso(value: Date | string) {
	return typeof value === 'string' && desktop
		? new Date(value.replace(' ', 'T') + 'Z').toISOString()
		: new Date(value).toISOString()
}
function fields(row: Entry) {
	return {
		id: row.id,
		kind: row.kind,
		created: iso(row.created),
		topicId: row.topic,
		topic: row.label,
		sessionId: row.session,
		duration: row.duration,
		bookmarked: !!row.bookmarked,
		title: row.title
	}
}
function preview(row: Entry, term: string) {
	const text = row.body.trim()
	const raw = text.split('\n', 1)[0]
	const first = raw.replace(/^#{1,6}\s+/, '').trim()
	const heading = row.title || first.slice(0, 130)
	const offset = first.length > 130 ? raw.indexOf(first) + 130 : raw.length
	const remaining = row.title ? text : text.slice(offset).trim()
	const match = term ? remaining.toLowerCase().indexOf(term.toLowerCase()) : -1
	const start = Math.max(0, match - 50)
	const end = start + Math.max(220, term.length + 50)
	const excerpt = remaining
		.slice(start, end)
		.replace(/^#{1,6}\s+/gm, '')
		.trim()
		.replace(/\s+/g, ' ')
	return {
		...fields(row),
		heading,
		excerpt:
			(start > 0 ? '…' : '') +
			excerpt +
			(remaining.length > end ? '…' : '')
	}
}
@Injectable()
export class LibraryService {
	constructor(private readonly db: DataSource) {}
	async list(owner: number, f: Filters) {
		const args: unknown[] = [owner]
		let sql = entries
		const term = f.q?.trim() ?? ''
		if (term) {
			const lower = desktop ? 'library_lower' : 'lower'
			const contains = (field: string) =>
				desktop
					? `instr(${lower}(${field}),?)>0`
					: `strpos(lower(${field}),?)>0`
			sql += ` AND (${contains("coalesce(e.title,'')")} OR ${contains('e.body')} OR EXISTS (
 SELECT 1 FROM library_sources l WHERE l.entry_id=e.id AND l.owner_id=e.owner AND l.deleted_at IS NULL
 AND (${contains("coalesce(l.title,'')")} OR ${contains('l.url')})))`
			args.push(...Array(4).fill(term.toLowerCase()))
		}
		if (f.topic) {
			sql += ' AND e.topic=?'
			args.push(f.topic)
		}
		if (f.kind) {
			sql += ' AND e.kind=?'
			args.push(f.kind)
		}
		if (f.saved) sql += ' AND b.sync_id IS NOT NULL'
		for (const [value, op] of [
			[f.from, '>='],
			[f.until, '<']
		] as const) {
			if (!value) continue
			const date = new Date(value)
			if (!Number.isFinite(date.getTime())) throw new BadRequestException()
			sql += desktop
				? ` AND julianday(e.created) ${op} julianday(?)`
				: ` AND e.created ${op} ?`
			args.push(date.toISOString())
		}
		const direction = f.sort === 'oldest' ? 'ASC' : 'DESC'
		const manager = this.db.manager
		const [{ total }] = await query<{ total: string | number }>(
			manager,
			`SELECT count(*) AS total FROM (${sql}) matches`,
			args
		)
		const rows = await query<Entry>(
			manager,
			sql +
				` ORDER BY e.created ${direction},e.id ${direction} LIMIT ? OFFSET ?`,
			[...args, pageSize, ((f.page ?? 1) - 1) * pageSize]
		)
		const topics = await query<{ id: number; label: string }>(
			manager,
			'SELECT id,label FROM topics WHERE "userId"=? AND deleted_at IS NULL ORDER BY label,id',
			[owner]
		)
		return {
			items: rows.map((row) => preview(row, term)),
			topics,
			total: Number(total),
			pages: Math.ceil(Number(total) / pageSize)
		}
	}
	async get(owner: number, id: string, manager = this.db.manager) {
		const [row] = await query<Entry>(manager, entries + ' AND e.id=?', [
			owner,
			id
		])
		if (!row) throw new NotFoundException()
		const sources = await query<Link>(
			manager,
			'SELECT sync_id AS id,title,url FROM library_sources WHERE owner_id=? AND entry_id=? AND deleted_at IS NULL ORDER BY position',
			[owner, id]
		)
		const revision = createHash('sha256')
			.update(JSON.stringify([row.body, row.title, row.topic, sources]))
			.digest('hex')
		return { ...fields(row), body: row.body, sources, revision }
	}
	async bookmark(owner: number, id: string, saved: boolean) {
		return this.db.transaction(async (manager) => {
			await this.get(owner, id, manager)
			await query(
				manager,
				`INSERT INTO library_bookmarks (sync_id,owner_id,entry_id,deleted_at) VALUES(?,?,?,?)
 ON CONFLICT(owner_id,entry_id) DO UPDATE SET deleted_at=excluded.deleted_at,updated_at=CURRENT_TIMESTAMP`,
				[randomUUID(), owner, id, saved ? null : new Date().toISOString()]
			)
			return saved
		})
	}
	async save(owner: number, note: Note, id?: string) {
		const title = note.title?.trim() || null
		const links = note.sources.map((link) => {
			let url: URL
			try {
				url = new URL(link.url)
			} catch {
				throw new BadRequestException('Invalid source')
			}
			if (
				!['http:', 'https:'].includes(url.protocol) ||
				url.username ||
				url.password
			)
				throw new BadRequestException('Invalid source')
			return { id: link.id, url: url.href, title: link.title?.trim() || null }
		})
		return this.db.transaction(async (m) => {
			const key = id ?? randomUUID()
			if (!desktop && id) {
				// Lock the existing note before checking its revision, including session editor writes.
				await query(
					m,
					'SELECT id FROM sessions WHERE "userId"=? AND note_sync_id=? FOR UPDATE',
					[owner, key]
				)
				await query(
					m,
					'SELECT sync_id FROM library_notes WHERE owner_id=? AND sync_id=? FOR UPDATE',
					[owner, key]
				)
			}
			const old = id ? await this.get(owner, id, m) : null
			if (old && old.kind !== 'note') throw new BadRequestException()
			if (old && old.revision !== note.revision)
				throw new ConflictException('Note changed')
			if (
				note.topicId &&
				!(
					await query(
						m,
						'SELECT id FROM topics WHERE "userId"=? AND id=? AND deleted_at IS NULL',
						[owner, note.topicId]
					)
				).length
			)
				throw new NotFoundException()
			if (old?.sessionId) {
				await query(
					m,
					'UPDATE sessions SET notes=?,note_title=?,updated_at=CURRENT_TIMESTAMP WHERE "userId"=? AND note_sync_id=?',
					[note.body, title, owner, key]
				)
			} else if (old) {
				await query(
					m,
					'UPDATE library_notes SET body=?,title=?,topic_id=?,updated_at=CURRENT_TIMESTAMP WHERE owner_id=? AND sync_id=?',
					[note.body, title, note.topicId ?? null, owner, key]
				)
			} else {
				await query(
					m,
					'INSERT INTO library_notes(body,title,topic_id,owner_id,sync_id) VALUES (?,?,?,?,?)',
					[note.body, title, note.topicId ?? null, owner, key]
				)
			}
			const previous = new Set(old?.sources.map((l) => l.id))
			for (const [pos, link] of links.entries()) {
				if (link.id) {
					if (!previous.delete(link.id))
						throw new BadRequestException('Invalid source identity')
					await query(
						m,
						'UPDATE library_sources SET url=?,title=?,position=?,updated_at=CURRENT_TIMESTAMP WHERE sync_id=? AND owner_id=? AND entry_id=?',
						[link.url, link.title, pos, link.id, owner, key]
					)
				} else
					await query(
						m,
						'INSERT INTO library_sources(url,title,position,sync_id,owner_id,entry_id) VALUES (?,?,?,?,?,?)',
						[link.url, link.title, pos, randomUUID(), owner, key]
					)
			}
			for (const removed of previous)
				await query(
					m,
					'UPDATE library_sources SET deleted_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE sync_id=? AND owner_id=?',
					[removed, owner]
				)
			return this.get(owner, key, m)
		})
	}
}
