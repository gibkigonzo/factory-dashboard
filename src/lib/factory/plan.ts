import { TRUSTED_AUTHORS, isRecord, type PrComment } from './blocks'

export interface PlanDecision {
  choice: string
  reason: string
  rejected: string[]
}

export interface PlanDependency {
  name: string
  version: string
  ecosystem: string
}

export interface Plan {
  summary: string
  size: { lines: number; files: number }
  level: string
  decisions: PlanDecision[]
  dependencies: PlanDependency[]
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

function parseDependency(value: unknown): PlanDependency | null {
  if (!isRecord(value)) return null
  const name = str(value.name)
  if (name === null) return null
  return { name, version: str(value.version) ?? '', ecosystem: str(value.ecosystem) ?? 'npm' }
}

/** Dependencies from the hidden `factory:plan-data` block (the tool contract); none when it is missing or broken. */
function parseDependencies(body: string): PlanDependency[] {
  const match = /<!--\s*factory:plan-data\s+([\s\S]*?)\s*-->/.exec(body)
  if (!match) return []
  try {
    const data: unknown = JSON.parse(match[1] ?? '')
    if (!isRecord(data) || !Array.isArray(data.dependencies)) return []
    return data.dependencies.map(parseDependency).filter((d): d is PlanDependency => d !== null)
  } catch {
    return []
  }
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
  return { summary, size: { lines, files }, level, decisions, dependencies: parseDependencies(body) }
}

/** Plan from the newest trusted `factory:plan` comment; `null` when there is none or its JSON is unusable. */
export function parsePlan(comments: PrComment[]): Plan | null {
  const newest = comments
    .filter((c) => TRUSTED_AUTHORS.includes(c.user.login) && c.body.includes(PLAN_MARKER))
    .sort((a, b) => b.id - a.id)[0]
  return newest ? parsePlanJson(newest.body) : null
}

const plurals = new Intl.PluralRules('pl')

function plural(n: number, one: string, few: string, many: string): string {
  const category = plurals.select(n)
  return `${n} ${category === 'one' ? one : category === 'few' ? few : many}`
}

/** Estimate line, e.g. "Szacunek: 90 linii, 4 pliki · prognoza High". */
export function planEstimate(plan: Plan): string {
  const lines = plural(plan.size.lines, 'linia', 'linie', 'linii')
  const files = plural(plan.size.files, 'plik', 'pliki', 'plików')
  return `Szacunek: ${lines}, ${files} · prognoza ${plan.level}`
}
