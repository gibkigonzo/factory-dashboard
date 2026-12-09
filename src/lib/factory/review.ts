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
