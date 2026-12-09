import { describe, expect, it } from 'vitest'
import { parseReview, reviewAction } from './review'
import type { PrComment } from './blocks'

const pr = { repo: 'o/r', number: 7 }
const bot = { login: 'github-actions[bot]' }

function ready(id: number, data: object, user = bot): PrComment {
  return { id, body: `<!-- factory:ready -->\n<!-- factory:ready-data ${JSON.stringify(data)} -->`, user }
}

function shadow(id: number, action: string): PrComment {
  return {
    id,
    body: `<!-- factory:shadow -->\n<!-- factory:shadow-data {"round":2,"level":"High","action":"${action}"} -->`,
    user: bot,
  }
}

describe('parseReview', () => {
  it('newest trusted ready comment wins', () => {
    const comments = [
      ready(1, { level: 'Low', action: 'review', round: 1 }),
      ready(2, { level: 'High', action: 'split', round: 2 }),
    ]
    expect(parseReview(pr, comments)).toEqual({ level: 'High', action: 'split', round: 2 })
  })

  it.each(['merge', 'escalate', 'veto-window'])('old shadow action %s means review', (action) => {
    expect(parseReview(pr, [shadow(1, action)])).toEqual({ level: 'High', action: 'review', round: 2 })
  })

  it('keeps fix-gates', () => {
    expect(reviewAction('o/r', 7, [ready(1, { level: 'Low', action: 'fix-gates' })])).toBe('fix-gates')
  })

  it('skips foreign authors and comments without the marker', () => {
    const data = { level: 'Low', action: 'review' }
    const noMarker: PrComment = { id: 5, body: `<!-- factory:ready-data ${JSON.stringify(data)} -->`, user: bot }
    expect(parseReview(pr, [ready(1, data, { login: 'mallory' }), noMarker])).toBeNull()
  })

  it('falls back to the previous valid comment when the newest block is broken', () => {
    const comments = [ready(3, { action: 'review' }), ready(1, { level: 'Low', action: 'review', round: 1 })]
    expect(parseReview(pr, comments)).toEqual({ level: 'Low', action: 'review', round: 1 })
  })
})
