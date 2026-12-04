import { describe, expect, it } from 'vitest'
import { gateOne } from './card'
import { parseJournal } from './journal'
import { projectCard, type CardIssue, type ProjectCardInput } from './projectCard'

function issue(number: number, labels: string[], extra: Partial<CardIssue> = {}): CardIssue {
  return {
    number,
    state: 'open',
    labels: labels.map((name) => ({ name })),
    title: `Issue ${number}`,
    body: null,
    updatedAt: '2026-12-01T10:00:00Z',
    ...extra,
  }
}

const base: ProjectCardInput = {
  repo: 'o/r',
  version: 'main',
  pushedAt: '2026-11-01T10:00:00Z',
  issues: [],
  prs: [],
  journal: { status: 'missing' },
}

describe('projectCard', () => {
  it('builds the card from issues, PRs, verdicts and journal', () => {
    const journal = parseJournal(
      'o/r',
      JSON.stringify({
        stopped: null,
        rows: [
          { title: 'A', state: 'scalony', level: 'Low', verdict: 'scaliłaby', rating: 'up', rounds: 1, stages: {} },
          {
            title: 'B',
            state: 'scalony',
            level: 'High',
            verdict: 'eskalowałaby',
            rating: 'down',
            rounds: 1,
            stages: {},
          },
        ],
      }),
    ).value
    const card = projectCard({
      ...base,
      issues: [issue(12, ['queued']), issue(13, ['queued']), issue(14, ['blocked']), issue(15, ['ready'])],
      prs: [
        { number: 22, branch: 'factory/12-a', updatedAt: '2026-12-02T10:00:00Z', verdict: 'merge' },
        { number: 23, branch: 'factory/13-b', updatedAt: '2026-11-20T10:00:00Z', verdict: null },
      ],
      journal,
    })
    expect(card.counters).toEqual({ inProgress: 1, yourDecision: 1, blocked: 1 })
    expect(card.line).toEqual({ kind: 'running' })
    expect(card.gate).toEqual(gateOne(journal))
    expect(card.journal).toBe('present')
    expect(card.lastActivity).toBe('2026-12-02T10:00:00.000Z')
  })

  it('stopped issue gives stopped line with the issue title as reason', () => {
    const card = projectCard({ ...base, issues: [issue(7, ['factory:stopped'], { title: 'Stop: przegląd' })] })
    expect(card.line).toEqual({ kind: 'stopped', reason: 'Stop: przegląd' })
  })

  it('missing journal gives empty gate', () => {
    const card = projectCard(base)
    expect(card.journal).toBe('missing')
    expect(card.gate.rated).toBe(0)
    expect(card.lastActivity).toBe('2026-11-01T10:00:00.000Z')
  })
})
