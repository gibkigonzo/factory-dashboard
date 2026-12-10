import { describe, expect, it } from 'vitest'
import { boardColumn, type BoardColumnId } from './board'
import { cardCounters, lineStatus, lineStatusText, sortProjects, type LineIssue } from './card'

const issue = (number: number, labels: string[], over: Partial<LineIssue> = {}): LineIssue => ({
  number,
  state: 'open',
  labels: labels.map((name) => ({ name })),
  title: `Issue ${number}`,
  body: null,
  ...over,
})

const stopBody = '<!-- factory:stop -->'
const limitBody = '<!-- factory:stop {"until":"2026-11-12T14:30:00Z"} -->'

describe('line status', () => {
  it('running without open factory:stopped issues, also when a closed one exists', () => {
    expect(lineStatus([issue(1, ['ready'])], 'UTC')).toEqual({ kind: 'running' })
    const closed = issue(2, ['factory:stopped'], { state: 'closed', body: stopBody })
    const status = lineStatus([closed], 'UTC')
    expect(status).toEqual({ kind: 'running' })
    expect(lineStatusText(status)).toBe('Taśma działa')
  })

  it('stopped with the issue title as reason for /stop', () => {
    const status = lineStatus([issue(3, ['factory:stopped'], { title: 'Stop teraz', body: stopBody })], 'UTC')
    expect(status).toEqual({ kind: 'stopped', reason: 'Stop teraz' })
    expect(lineStatusText(status)).toBe('Zatrzymana')
  })

  it('limit until HH:MM from the marker', () => {
    const status = lineStatus([issue(4, ['factory:stopped'], { body: limitBody })], 'UTC')
    expect(status).toEqual({ kind: 'limit', until: '14:30' })
    expect(lineStatusText(status)).toBe('Limit do 14:30')
  })

  it('/stop issue wins over the limit issue', () => {
    const limit = issue(1, ['factory:stopped'], { body: limitBody })
    const stop = issue(5, ['factory:stopped'], { title: 'Ręczny stop', body: stopBody })
    expect(lineStatus([limit, stop], 'UTC')).toEqual({ kind: 'stopped', reason: 'Ręczny stop' })
  })
})

describe('counters from board columns', () => {
  it('counts the three columns', () => {
    const columns: BoardColumnId[] = [
      'in-progress',
      'in-progress',
      'your-decision',
      'blocked',
      'done',
      'done',
      'done',
      'ready',
    ]
    expect(cardCounters(columns)).toEqual({ inProgress: 2, yourDecision: 1, blocked: 1 })
  })

  it('zero for an empty list', () => {
    expect(cardCounters([])).toEqual({ inProgress: 0, yourDecision: 0, blocked: 0 })
  })

  it('blocked task with a question is counted as your decision', () => {
    const columns = [
      boardColumn({ state: 'open', labels: ['blocked', 'question'], pr: null }),
      boardColumn({ state: 'open', labels: ['blocked'], pr: null }),
    ]
    expect(cardCounters(columns)).toEqual({ inProgress: 0, yourDecision: 1, blocked: 1 })
  })
})

describe('sorts projects', () => {
  const card = (name: string, yourDecision: number, hour: number) => ({
    name,
    yourDecision,
    lastActivity: `2026-11-12T${String(hour).padStart(2, '0')}:00:00Z`,
  })

  it('puts your-decision first, then newest activity', () => {
    const input = [card('A', 0, 10), card('B', 2, 8), card('C', 1, 9), card('D', 0, 11)]
    const copy = [...input]
    expect(sortProjects(input).map((c) => c.name)).toEqual(['C', 'B', 'D', 'A'])
    expect(input).toEqual(copy)
  })
})
