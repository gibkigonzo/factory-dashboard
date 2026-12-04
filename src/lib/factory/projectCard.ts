import { boardColumn, type BoardColumnId } from './board'
import {
  cardCounters,
  gateOne,
  lineStatus,
  type CardCounters,
  type GateOne,
  type LineIssue,
  type LineStatus,
} from './card'
import type { Journal } from './journal'
import { parseTasks, taskNumberFromBranch } from './tasks'

export interface CardIssue extends LineIssue {
  updatedAt: string
}

export interface CardPr {
  number: number
  branch: string
  updatedAt: string
  /** Action of the current shadow verdict, `null` when there is none yet. */
  verdict: string | null
}

export interface ProjectCardInput {
  repo: string
  version: string | null
  pushedAt: string
  /** Open issues without pull requests. */
  issues: CardIssue[]
  /** Open pull requests. */
  prs: CardPr[]
  journal: Journal
}

export interface ProjectCard {
  repo: string
  version: string | null
  line: LineStatus
  counters: CardCounters
  gate: GateOne
  lastActivity: string
  journal: Journal['status']
  problems: string[]
}

function latest(dates: string[]): string {
  const times = dates.map((d) => new Date(d).getTime()).filter((t) => !Number.isNaN(t))
  return new Date(Math.max(...times)).toISOString()
}

/** Builds the project card from already fetched data; no requests here. */
export function projectCard(input: ProjectCardInput): ProjectCard {
  const parsed = parseTasks(input.repo, input.issues)
  const byNumber = new Map(input.issues.map((issue) => [issue.number, issue]))
  const columns: BoardColumnId[] = parsed.value.flatMap((task) => {
    const issue = byNumber.get(task.number)
    if (!issue) return []
    const pr = input.prs.find((p) => taskNumberFromBranch(p.branch) === task.number)
    return [
      boardColumn({ state: issue.state, labels: task.labels, pr: pr ? { open: true, verdict: pr.verdict } : null }),
    ]
  })
  return {
    repo: input.repo,
    version: input.version,
    line: lineStatus(input.issues),
    counters: cardCounters(columns),
    gate: gateOne(input.journal),
    lastActivity: latest([
      input.pushedAt,
      ...input.issues.map((i) => i.updatedAt),
      ...input.prs.map((p) => p.updatedAt),
    ]),
    journal: input.journal.status,
    problems: parsed.problems.map((p) => p.reason),
  }
}
