import { TRUSTED_AUTHORS, isRecord } from './blocks'
import type { PrComment } from './verdicts'

export interface PlanDecision {
  choice: string
  reason: string
  rejected: string[]
}

export interface Plan {
  summary: string
  size: { lines: number; files: number }
  level: string
  decisions: PlanDecision[]
}

const PLAN_MARKER = '<!-- factory:plan -->'

function str(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function parseDecision(value: unknown): PlanDecision | null {
  if (!isRecord(value)) return null
  const choice = str(value.choice)
  if (choice === null) return null
  const rejected = Array.isArray(value.rejected)
    ? value.rejected.filter((item): item is string => typeof item === 'string')
    : []
  return { choice, reason: str(value.reason) ?? '', rejected }
}

function parsePlanJson(body: string): Plan | null {
  const match = /```json\s*\n([\s\S]*?)\n\s*```/.exec(body)
  if (!match) return null
  let data: unknown
  try {
    data = JSON.parse(match[1] ?? '')
  } catch {
    return null
  }
  if (!isRecord(data) || !isRecord(data.size)) return null
  const summary = str(data.summary)
  const level = str(data.expected_level)
  const { lines, files } = data.size
  if (summary === null || level === null || typeof lines !== 'number' || typeof files !== 'number') return null
  const decisions = Array.isArray(data.decisions)
    ? data.decisions.map(parseDecision).filter((d): d is PlanDecision => d !== null)
    : []
  return { summary, size: { lines, files }, level, decisions }
}

/** Plan from the newest trusted `factory:plan` comment; `null` when there is none or its JSON is unusable. */
export function parsePlan(comments: PrComment[]): Plan | null {
  const newest = comments
    .filter((c) => TRUSTED_AUTHORS.includes(c.user.login) && c.body.includes(PLAN_MARKER))
    .sort((a, b) => b.id - a.id)[0]
  return newest ? parsePlanJson(newest.body) : null
}

function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return `${n} ${one}`
  const last = n % 10
  const lastTwo = n % 100
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? `${n} ${few}` : `${n} ${many}`
}

/** Estimate line, e.g. "Szacunek: 90 linii, 4 pliki · prognoza High". */
export function planEstimate(plan: Plan): string {
  const lines = plural(plan.size.lines, 'linia', 'linie', 'linii')
  const files = plural(plan.size.files, 'plik', 'pliki', 'plików')
  return `Szacunek: ${lines}, ${files} · prognoza ${plan.level}`
}
