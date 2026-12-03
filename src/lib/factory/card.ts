import type { BoardColumnId } from './board'
import type { Journal, JournalTask } from './journal'
import { stoppedIssues } from './stop'
import type { GithubIssue } from './tasks'

export const LINE_RUNNING_TEXT = 'Taśma działa'
export const LINE_STOPPED_TEXT = 'Zatrzymana'
export const LINE_LIMIT_PREFIX = 'Limit do'

export const GATE_PRS = 20
export const GATE_LOW = 8

export interface LineIssue extends GithubIssue {
  title: string
  body: string | null
}

export type LineStatus = { kind: 'running' } | { kind: 'stopped'; reason: string } | { kind: 'limit'; until: string }

const STOP_MARKER = /<!--\s*factory:stop(?:\s+(\{.*?\}))?\s*-->/s

/** Reads the `until` of the stop marker: `null` when there is no marker or no time (/stop). */
function stopUntil(body: string | null): string | null {
  const match = body === null ? null : STOP_MARKER.exec(body)
  if (!match?.[1]) return null
  try {
    const data: unknown = JSON.parse(match[1])
    const until = typeof data === 'object' && data !== null ? (data as { until?: unknown }).until : undefined
    return typeof until === 'string' ? until : null
  } catch {
    return null
  }
}

function formatTime(iso: string, timeZone?: string): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(date)
}

/** The /stop issue wins over the limit issue, because it waits for /start. */
export function lineStatus(issues: LineIssue[], timeZone?: string): LineStatus {
  const stopped = stoppedIssues(issues).sort((a, b) => a.number - b.number)
  const withLimit = stopped.map((issue) => {
    const until = stopUntil(issue.body)
    return { issue, time: until === null ? null : formatTime(until, timeZone) }
  })
  const manual = withLimit.find((s) => s.time === null)
  if (manual) return { kind: 'stopped', reason: manual.issue.title }
  const limit = withLimit[0]
  if (limit?.time) return { kind: 'limit', until: limit.time }
  return { kind: 'running' }
}

export function lineStatusText(status: LineStatus): string {
  if (status.kind === 'running') return LINE_RUNNING_TEXT
  if (status.kind === 'stopped') return LINE_STOPPED_TEXT
  return `${LINE_LIMIT_PREFIX} ${status.until}`
}

export interface CardCounters {
  inProgress: number
  yourDecision: number
  blocked: number
}

export function cardCounters(columns: BoardColumnId[]): CardCounters {
  const count = (id: BoardColumnId) => columns.filter((c) => c === id).length
  return { inProgress: count('in-progress'), yourDecision: count('your-decision'), blocked: count('blocked') }
}

export interface GateOne {
  rated: number
  of: number
  /** Agreement in percent, `null` when nothing is rated. */
  agreement: number | null
  low: number
  lowOf: number
}

const WOULD_MERGE = 'scaliłaby'
const CLOSED_UNMERGED = 'zamknięty bez merge’u'

function wouldMerge(task: JournalTask): boolean {
  return task.verdict === WOULD_MERGE
}

function falseLow(task: JournalTask): boolean {
  if (!wouldMerge(task)) return false
  const state = task.state.replace(/'/g, '’')
  return task.rating === 'down' || task.reverted === true || state === CLOSED_UNMERGED
}

export function gateOne(journal: Journal): GateOne {
  const empty: GateOne = { rated: 0, of: GATE_PRS, agreement: null, low: 0, lowOf: GATE_LOW }
  if (journal.status !== 'present') return empty
  // Journal rows are appended in verdict order, so the newest verdict is the last row.
  const window = [...journal.tasks]
    .reverse()
    .filter((t) => t.rating !== undefined || falseLow(t))
    .slice(0, GATE_PRS)
  if (window.length === 0) return empty
  const ratedCount = window.filter((t) => t.rating !== undefined).length
  const up = window.filter((t) => t.rating === 'up').length
  const low = window.filter((t) => wouldMerge(t) && t.rating === 'up' && !falseLow(t) && t.level === 'Low').length
  return {
    rated: window.length,
    of: GATE_PRS,
    agreement: ratedCount === 0 ? null : Math.round((up / ratedCount) * 100),
    low,
    lowOf: GATE_LOW,
  }
}

export interface SortableProject {
  yourDecision: number
  lastActivity: string
}

export function sortProjects<T extends SortableProject>(cards: T[]): T[] {
  const time = (c: T) => new Date(c.lastActivity).getTime()
  return [...cards].sort((a, b) => {
    const decision = Number(b.yourDecision > 0) - Number(a.yourDecision > 0)
    return decision !== 0 ? decision : time(b) - time(a)
  })
}
