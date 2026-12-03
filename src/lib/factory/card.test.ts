import { describe, expect, it } from 'vitest'
import { boardColumn, type BoardColumnId } from './board'
import { cardCounters, gateOne, lineStatus, lineStatusText, sortProjects, type LineIssue } from './card'
import type { Journal, JournalTask } from './journal'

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

const task = (n: number, over: Partial<JournalTask> = {}): JournalTask => ({
  issue: n,
  title: `T${n}`,
  state: 'merged',
  level: 'Low',
  verdict: 'scaliłaby',
  rating: 'up',
  rounds: 1,
  stages: {},
  ...over,
})

const present = (tasks: JournalTask[]): Journal => ({
  status: 'present',
  line: { stopped: false },
  tasks,
  lineProblems: [],
})

describe('gate 1', () => {
  it('counts rated rows, agreement and accurate Low', () => {
    const rest = { level: 'High', verdict: 'eskaluje' }
    const tasks = [
      ...Array.from({ length: 5 }, (_, i) => task(i)),
      ...Array.from({ length: 9 }, (_, i) => task(10 + i, rest)),
      task(30, { ...rest, rating: 'down' }),
    ]
    const unrated: JournalTask = { ...task(31), verdict: 'eskaluje', level: 'High' }
    delete unrated.rating
    expect(gateOne(present([...tasks, unrated]))).toEqual({ rated: 15, of: 20, agreement: 93, low: 5, lowOf: 8 })
  })

  it('takes only the 20 newest rated rows', () => {
    const tasks = [task(0, { rating: 'down' }), ...Array.from({ length: 20 }, (_, i) => task(i + 1))]
    const gate = gateOne(present(tasks))
    expect(gate.rated).toBe(20)
    expect(gate.agreement).toBe(100)
  })

  it('reverted or closed unmerged PR is not an accurate Low', () => {
    const tasks = [task(1, { reverted: true }), task(2, { state: 'zamknięty bez merge’u' }), task(3)]
    expect(gateOne(present(tasks)).low).toBe(1)
  })

  it('unrated false Low enters the window and lowers agreement', () => {
    const closed = task(2, { state: 'zamknięty bez merge’u' })
    delete closed.rating
    expect(gateOne(present([task(1), closed]))).toEqual({ rated: 2, of: 20, agreement: 100, low: 1, lowOf: 8 })
  })

  it('agreement divides by rated PRs in the window, not by the whole window', () => {
    const closed = task(3, { state: 'zamknięty bez merge’u' })
    delete closed.rating
    const gate = gateOne(present([task(1), task(2, { rating: 'down' }), closed]))
    expect(gate.rated).toBe(3)
    expect(gate.agreement).toBe(50)
  })

  it('window starts from the newest verdict', () => {
    const tasks = [...Array.from({ length: 20 }, (_, i) => task(i)), task(99, { rating: 'down' })]
    expect(gateOne(present(tasks)).agreement).toBe(95)
  })

  it('normalizes the apostrophe in the closed-unmerged state', () => {
    const closed = task(2, { state: "zamknięty bez merge'u" })
    delete closed.rating
    expect(gateOne(present([task(1), closed])).rated).toBe(2)
  })

  it.each([['missing' as const], ['invalid' as const]])('%s journal gives zero rated PRs', (status) => {
    expect(gateOne({ status })).toEqual({ rated: 0, of: 20, agreement: null, low: 0, lowOf: 8 })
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
