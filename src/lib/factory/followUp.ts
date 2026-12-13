import { authoredBlocks, isRecord, trustedComments, type PrComment, type PrRef } from './blocks'

export interface FollowUp {
  perspective: string
  level: string
  summary: string
}

const REPORT_MARKER = '<!-- factory:report -->'
const LEVEL_ORDER = ['critical', 'high', 'medium', 'low']

function parseFollowUp(value: unknown): FollowUp | null {
  if (!isRecord(value) || value.kind === 'design-system') return null
  const { perspective, level, summary } = value
  if (typeof perspective !== 'string' || typeof level !== 'string' || typeof summary !== 'string') return null
  if (perspective.trim() === '' || level.trim() === '' || summary.trim() === '') return null
  return { perspective, level, summary }
}

function levelRank(level: string): number {
  const index = LEVEL_ORDER.indexOf(level.toLowerCase())
  return index === -1 ? LEVEL_ORDER.length : index
}

/**
 * Review follow-ups from the newest trusted `factory:report` comment, most severe first.
 * Older reports describe an earlier round and are ignored; `kind: design-system` notes are skipped.
 */
export function parseFollowUps(comments: PrComment[], pr: PrRef): FollowUp[] {
  const report = trustedComments(comments).find((c) => c.body.includes(REPORT_MARKER))
  if (!report) return []
  const entries = authoredBlocks(report.body, report.user.login, 'follow-up', pr).value.flatMap((block) =>
    Array.isArray(block) ? block : [block],
  )
  return entries
    .map(parseFollowUp)
    .filter((note): note is FollowUp => note !== null)
    .map((note, index) => ({ note, index }))
    .sort((a, b) => levelRank(a.note.level) - levelRank(b.note.level) || a.index - b.index)
    .map(({ note }) => note)
}
