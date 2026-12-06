import { TRUSTED_AUTHORS, authoredBlocks, isRecord, type PrRef } from './blocks'
import type { PrComment } from './verdicts'

export interface RiskRule {
  rule: string
  name: string
  level: string
  reasons: string[]
}

export interface RiskAssessment {
  level: string
  split: boolean
  gates: string[]
  rules: RiskRule[]
  top: string
}

const REPORT_MARKER = '<!-- factory:report -->'

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function parseRule(value: unknown): RiskRule | null {
  if (!isRecord(value)) return null
  const { rule, name, level } = value
  if (typeof rule !== 'string' || typeof name !== 'string' || typeof level !== 'string') return null
  return { rule, name, level, reasons: strings(value.reasons) }
}

function parseAssessment(value: unknown): RiskAssessment | null {
  if (!isRecord(value) || typeof value.level !== 'string' || typeof value.top !== 'string') return null
  if (!Array.isArray(value.rules)) return null
  const rules = value.rules.map(parseRule).filter((r): r is RiskRule => r !== null)
  return { level: value.level, split: value.split === true, gates: strings(value.gates), rules, top: value.top }
}

/** Risk assessment from the newest trusted `factory:report` comment with a usable `risk-data` block; `null` when none. */
export function parseRiskAssessment(comments: PrComment[], pr: PrRef): RiskAssessment | null {
  const reports = comments
    .filter((c) => TRUSTED_AUTHORS.includes(c.user.login) && c.body.includes(REPORT_MARKER))
    .sort((a, b) => b.id - a.id)
  for (const report of reports) {
    const assessment = parseAssessment(authoredBlocks(report.body, report.user.login, 'risk-data', pr).value[0])
    if (assessment) return assessment
  }
  return null
}
