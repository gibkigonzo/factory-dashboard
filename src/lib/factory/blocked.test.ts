import { describe, expect, it } from 'vitest'
import { splitOption, taskAttention } from './blocked'

const comment = (id: number, body: string, login = 'github-actions[bot]') => ({ id, body, user: { login } })
const questionBlock = (data: unknown) => `<!-- factory:question ${JSON.stringify(data)} -->`
const reasonBlock = (data: unknown) => `<!-- factory:blocked-reason ${JSON.stringify(data)} -->`

const question = {
  stage: 'plan',
  command: '/plan',
  questions: [
    {
      question: 'Który format?',
      options: ['CSV z banków: Najwięcej banków go eksportuje.', 'MT940', 'Oba — Większe zadanie.'],
      recommended: 1,
    },
  ],
  at: '2026-12-01T10:00:00Z',
}

describe('taskAttention', () => {
  it('parses factory:question and factory:blocked-reason blocks', () => {
    const asked = taskAttention(['blocked', 'question'], [comment(1, questionBlock(question))])
    expect(asked).toEqual({
      kind: 'question',
      question: {
        stage: 'plan',
        command: '/plan',
        questions: [
          {
            text: 'Który format?',
            options: [
              { letter: 'A', name: 'CSV z banków', description: 'Najwięcej banków go eksportuje.' },
              { letter: 'B', name: 'MT940', description: '' },
              { letter: 'C', name: 'Oba', description: 'Większe zadanie.' },
            ],
            recommended: 0,
          },
        ],
      },
    })
    const blocked = taskAttention(['blocked'], [comment(1, reasonBlock({ stage: 'implement', reason: 'Brak klucza' }))])
    expect(blocked).toEqual({ kind: 'blocked', block: { stage: 'implement', reason: 'Brak klucza' } })
  })

  it('is null without the blocked label', () => {
    expect(taskAttention([], [comment(1, reasonBlock({ stage: 'plan', reason: 'x' }))])).toBeNull()
  })

  it('takes the newest trusted block', () => {
    const result = taskAttention(
      ['blocked'],
      [
        comment(7, reasonBlock({ stage: 'plan', reason: 'Starszy' })),
        comment(9, reasonBlock({ stage: 'queue', reason: 'Nowszy' })),
        comment(3, reasonBlock({ stage: 'plan', reason: 'Najstarszy' })),
      ],
    )
    expect(result).toEqual({ kind: 'blocked', block: { stage: 'queue', reason: 'Nowszy' } })
  })

  it('skips untrusted authors', () => {
    const trusted = comment(5, reasonBlock({ stage: 'plan', reason: 'Zaufany' }))
    const foreign = comment(8, reasonBlock({ stage: 'plan', reason: 'Obcy' }), 'obcy-autor')
    expect(taskAttention(['blocked'], [trusted, foreign])).toEqual({
      kind: 'blocked',
      block: { stage: 'plan', reason: 'Zaufany' },
    })
    expect(taskAttention(['blocked'], [foreign])).toEqual({ kind: 'blocked', block: null })
  })

  it('treats invalid JSON and missing fields as no block', () => {
    const broken = [
      comment(1, '<!-- factory:blocked-reason {nie json -->'),
      comment(2, reasonBlock({ stage: 'plan' })),
      comment(3, questionBlock({ stage: 'plan', questions: [] })),
    ]
    expect(taskAttention(['blocked'], broken)).toEqual({ kind: 'blocked', block: null })
    expect(taskAttention(['blocked', 'question'], broken)).toEqual({ kind: 'question', question: null })
  })

  it('has no recommendation when it is out of range', () => {
    const data = { ...question, questions: [{ ...question.questions[0], recommended: 9 }] }
    const result = taskAttention(['blocked', 'question'], [comment(1, questionBlock(data))])
    expect(result).toMatchObject({ question: { questions: [{ recommended: null }] } })
  })
})

describe('splitOption', () => {
  it('keeps the whole text as the name without a separator', () => {
    expect(splitOption('MT940', 1)).toEqual({ letter: 'B', name: 'MT940', description: '' })
  })
})
