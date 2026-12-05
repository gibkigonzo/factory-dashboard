import { BOARD_COLUMNS, boardColumn, type BoardColumnId } from './board'
import { lineStatus, type LineIssue, type LineStatus } from './card'
import { parseUsage } from './costs'
import { parseTasks, taskNumberFromBranch } from './tasks'
import { parseVerdicts, type PrComment, type Rating } from './verdicts'

/** How many most recently closed tasks the "Zrobione" column shows. */
export const DONE_LIMIT = 5

/** Texts of the verdict actions; owner-owned wording. */
export const VERDICT_TEXTS: Record<string, string> = {
  merge: 'scaliłaby',
  escalate: 'do Ciebie',
  split: 'do podziału',
}

export interface BoardIssue extends LineIssue {
  title: string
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
}

export interface BoardTask {
  number: number
  title: string
  url: string
  level?: string
  verdict?: string
  rating?: Rating
  round?: number
  /** Total cost in USD from `factory:usage` blocks. */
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

function prDetails(repo: string, pr: BoardPr): Partial<BoardTask> {
  const owner = repo.split('/')[0] ?? ''
  const ref = { repo, number: pr.number }
  const current = parseVerdicts(ref, owner, pr.comments).value.current
  const usage = parseUsage(ref, { body: pr.body ?? '', user: { login: pr.author } }, pr.comments).value
  const details: Partial<BoardTask> = {}
  if (current) {
    details.level = current.level
    details.rating = current.rating
    details.round = current.round
    const text = VERDICT_TEXTS[current.action]
    if (text !== undefined) details.verdict = text
  }
  if (usage.length > 0) details.cost = usage.reduce((sum, record) => sum + record.cost, 0)
  return details
}

function closedTime(issue: BoardIssue): number {
  const time = new Date(issue.closedAt ?? '').getTime()
  return Number.isNaN(time) ? 0 : time
}

/** Builds the board of one project from already fetched data; no requests here. */
export function projectBoard(input: ProjectBoardInput): ProjectBoard {
  const { repo } = input
  const byColumn = new Map<BoardColumnId, BoardTask[]>(BOARD_COLUMNS.map((c) => [c.id, []]))

  const open = new Map(input.openIssues.map((issue) => [issue.number, issue]))
  for (const task of parseTasks(repo, input.openIssues).value) {
    const issue = open.get(task.number)
    if (!issue) continue
    const pr = input.prs.find((p) => taskNumberFromBranch(p.branch) === task.number)
    const verdict = pr ? parseVerdicts({ repo, number: pr.number }, repo.split('/')[0] ?? '', pr.comments) : null
    const column = boardColumn({
      state: issue.state,
      labels: task.labels,
      pr: pr ? { open: true, verdict: verdict?.value.current?.action ?? null } : null,
    })
    byColumn.get(column)?.push({
      number: issue.number,
      title: issue.title,
      url: taskUrl(repo, issue.number),
      ...(pr ? prDetails(repo, pr) : {}),
    })
  }

  const closedNumbers = new Set(parseTasks(repo, input.closedIssues).value.map((t) => t.number))
  const closed = input.closedIssues
    .filter((issue) => closedNumbers.has(issue.number))
    .sort((a, b) => closedTime(b) - closedTime(a))
  const doneTasks: BoardTask[] = closed
    .slice(0, DONE_LIMIT)
    .map((issue) => ({ number: issue.number, title: issue.title, url: taskUrl(repo, issue.number) }))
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
