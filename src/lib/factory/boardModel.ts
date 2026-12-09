import { BOARD_COLUMNS, boardColumn, pausedMarker, questionMarker, type BoardColumnId } from './board'
import { lineStatus, type LineIssue, type LineStatus } from './card'
import { parseUsage } from './costs'
import type { Journal } from './journal'
import { parseTasks, taskNumberFromBranch } from './tasks'
import type { PrComment } from './blocks'
import { parseReview, reviewAction } from './review'

/** How many most recently closed tasks the "Zrobione" column shows. */
export const DONE_LIMIT = 5

export interface BoardIssue extends LineIssue {
  title: string
  /** When the issue was created; `null` or missing when unknown. */
  createdAt?: string | null
  /** When the issue was closed; `null` or missing for open ones. */
  closedAt?: string | null
}

export interface BoardPr {
  number: number
  branch: string
  body: string | null
  author: string
  /** Comments of the PR; empty for PRs outside `factory/*`. */
  comments: PrComment[]
}

export interface ProjectBoardInput {
  repo: string
  /** Open issues without pull requests. */
  openIssues: BoardIssue[]
  /** Closed issues without pull requests. */
  closedIssues: BoardIssue[]
  /** Open pull requests. */
  prs: BoardPr[]
  /** Journal of the project; gives the details of closed tasks. */
  journal?: Journal
  /** Current time, for the age of new tasks; defaults to now. */
  now?: Date
}

export interface BoardTask {
  number: number
  title: string
  url: string
  /** Kind of an open task: "notatka", "spec" or the question marker. */
  badge?: string
  /** What the task waits for, e.g. "czeka na plan". */
  status?: string
  /** Number of the open task this one waits for (queued tasks). */
  waitsFor?: number
  level?: string
  round?: number
  /** Total cost in USD from `factory:usage` blocks and the usage of review comments. */
  cost?: number
}

export interface BoardColumn {
  id: BoardColumnId
  title: string
  tasks: BoardTask[]
}

export interface ProjectBoard {
  repo: string
  columns: BoardColumn[]
  done: { tasks: BoardTask[]; total: number; closedUrl: string }
  line: LineStatus
}

function taskUrl(repo: string, number: number): string {
  return `https://github.com/${repo}/issues/${number}`
}

const COLUMN_STATUS: Partial<Record<BoardColumnId, string>> = {
  ready: 'czeka na plan',
  'needs-approval': 'czeka na Twoją zgodę',
}

const DAY_MS = 24 * 60 * 60 * 1000

/** "od 3 dni" for a task created at least a day ago; `undefined` otherwise. */
export function ageText(createdAt: string | null | undefined, now: Date): string | undefined {
  const created = new Date(createdAt ?? '').getTime()
  if (Number.isNaN(created)) return undefined
  const days = Math.floor((now.getTime() - created) / DAY_MS)
  if (days < 1) return undefined
  return days === 1 ? 'od 1 dnia' : `od ${days} dni`
}

/** Number from the "Zależy od: #N" line of a spec; `null` when there is none. */
export function dependencyNumber(body: string | null): number | null {
  const match = body === null ? null : /^(?:#{1,6}\s*)?Zależy od:?\s*#(\d+)/im.exec(body)
  return match ? Number(match[1]) : null
}

function openDetails(labels: string[], column: BoardColumnId): Partial<BoardTask> {
  const details: Partial<BoardTask> = {}
  const question = questionMarker(labels)
  if (question !== null) details.badge = question
  else if (column === 'new') details.badge = labels.includes('idea') ? 'notatka' : 'spec'
  const status = question !== null ? 'plan czeka na odpowiedź' : (pausedMarker(labels) ?? COLUMN_STATUS[column])
  if (status !== undefined) details.status = status
  return details
}

function prDetails(repo: string, pr: BoardPr): Partial<BoardTask> {
  const ref = { repo, number: pr.number }
  const review = parseReview(ref, pr.comments)
  const usage = parseUsage(ref, { body: pr.body ?? '', user: { login: pr.author } }, pr.comments).value
  const details: Partial<BoardTask> = {}
  if (review) {
    details.level = review.level
    if (review.round !== undefined) details.round = review.round
  }
  if (usage.length > 0) details.cost = usage.reduce((sum, record) => sum + record.cost, 0)
  return details
}

function journalDetails(journal: Journal | undefined, issue: number): Partial<BoardTask> {
  if (journal?.status !== 'present') return {}
  const row = journal.tasks.find((t) => t.issue === issue)
  if (!row) return {}
  const details: Partial<BoardTask> = {}
  if (row.level !== undefined) details.level = row.level
  const costs = Object.values(row.stages)
  if (costs.length > 0) details.cost = costs.reduce((sum, cost) => sum + cost, 0)
  return details
}

function closedTime(issue: BoardIssue): number {
  const time = new Date(issue.closedAt ?? '').getTime()
  return Number.isNaN(time) ? 0 : time
}

/** Builds the board of one project from already fetched data; no requests here. */
export function projectBoard(input: ProjectBoardInput): ProjectBoard {
  const { repo } = input
  const now = input.now ?? new Date()
  const byColumn = new Map<BoardColumnId, BoardTask[]>(BOARD_COLUMNS.map((c) => [c.id, []]))

  const open = new Map(input.openIssues.map((issue) => [issue.number, issue]))
  for (const task of parseTasks(repo, input.openIssues).value) {
    const issue = open.get(task.number)
    if (!issue) continue
    const pr = input.prs.find((p) => taskNumberFromBranch(p.branch) === task.number)
    const column = boardColumn({
      state: issue.state,
      labels: task.labels,
      pr: pr ? { open: true, action: reviewAction(repo, pr.number, pr.comments) } : null,
    })
    const dependency = column === 'queued' ? dependencyNumber(issue.body) : null
    const age = column === 'new' ? ageText(issue.createdAt, now) : undefined
    byColumn.get(column)?.push({
      number: issue.number,
      title: issue.title,
      url: taskUrl(repo, issue.number),
      ...(age !== undefined ? { status: age } : {}),
      ...openDetails(task.labels, column),
      ...(dependency !== null && open.has(dependency) ? { waitsFor: dependency } : {}),
      ...(pr ? prDetails(repo, pr) : {}),
    })
  }

  const closedNumbers = new Set(parseTasks(repo, input.closedIssues).value.map((t) => t.number))
  const closed = input.closedIssues
    .filter((issue) => closedNumbers.has(issue.number))
    .sort((a, b) => closedTime(b) - closedTime(a))
  const doneTasks: BoardTask[] = closed.slice(0, DONE_LIMIT).map((issue) => ({
    number: issue.number,
    title: issue.title,
    url: taskUrl(repo, issue.number),
    ...journalDetails(input.journal, issue.number),
  }))
  byColumn.get('done')?.push(...doneTasks)

  return {
    repo,
    columns: BOARD_COLUMNS.map(({ id, title }) => ({ id, title, tasks: byColumn.get(id) ?? [] })),
    done: {
      tasks: doneTasks,
      total: closed.length,
      closedUrl: `https://github.com/${repo}/issues?q=is%3Aissue+is%3Aclosed`,
    },
    line: lineStatus(input.openIssues),
  }
}
