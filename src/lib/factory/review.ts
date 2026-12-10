import { extractBlocks, isRecord, trustedComments, type PrComment } from './blocks'

export type ReviewAction = 'review' | 'split' | 'fix-gates'

export interface Review {
  level: string
  action: ReviewAction
  round?: number
}

const MARKER = /<!--\s*factory:(?:ready|shadow)\s*-->/
const OLD_ACTIONS = new Set(['merge', 'escalate', 'veto-window'])

/** Block names; `shadow-data` is the format from before the shadow mode ended. */
export const REVIEW_BLOCKS = ['ready-data', 'shadow-data'] as const

function toAction(action: string): ReviewAction {
  if (OLD_ACTIONS.has(action)) return 'review'
  return action === 'split' || action === 'fix-gates' ? action : 'review'
}

/** Review of a PR from the newest valid trusted `factory:ready` (or old `factory:shadow`) comment. */
export function parseReview(pr: { repo: string; number: number }, comments: PrComment[]): Review | null {
  for (const comment of trustedComments(comments)) {
    if (!MARKER.test(comment.body)) continue
    for (const name of REVIEW_BLOCKS) {
      const blocks = extractBlocks(comment.body, name, pr).value
      for (const block of blocks.reverse()) {
        if (!isRecord(block) || typeof block.level !== 'string' || typeof block.action !== 'string') continue
        const review: Review = { level: block.level, action: toAction(block.action) }
        if (typeof block.round === 'number') review.round = block.round
        return review
      }
    }
  }
  return null
}

/** Action of the PR's review, `null` when there is none yet. */
export function reviewAction(repo: string, number: number, comments: PrComment[]): ReviewAction | null {
  return parseReview({ repo, number }, comments)?.action ?? null
}

/** The factory default of max_review_rounds; the app does not read factory.yml. */
export const MAX_REVIEW_ROUNDS = 3

/** Highest N of the `factory:round-N` labels, `null` when the PR has none. */
export function prRound(labels: string[]): number | null {
  let round: number | null = null
  for (const label of labels) {
    const match = /^factory:round-(\d+)$/.exec(label)
    if (match && (round === null || Number(match[1]) > round)) round = Number(match[1])
  }
  return round
}

const LEVEL_DESCRIPTIONS: Record<string, string> = {
  Low: 'Poziom Low: wystarczy szybki przegląd.',
  Medium: 'Poziom Medium: zmianę warto przejrzeć uważnie.',
  High: 'Poziom High: zmiana wymaga dokładnego sprawdzenia.',
}

/** Description of the decision card: the level sentence (when known) and the merge reminder. */
export function levelDescription(level: string): string {
  const merge = 'Fabryka niczego nie scala, PR scalasz Ty.'
  const text = Object.hasOwn(LEVEL_DESCRIPTIONS, level) ? LEVEL_DESCRIPTIONS[level] : null
  return text ? `${text} ${merge}` : merge
}
