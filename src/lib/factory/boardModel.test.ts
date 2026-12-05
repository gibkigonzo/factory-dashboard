import { describe, expect, it } from 'vitest'
import { BOARD_COLUMNS } from './board'
import { projectBoard, type BoardIssue, type BoardPr, type ProjectBoardInput } from './boardModel'

const repo = 'owner/repo'
const bot = { login: 'github-actions[bot]' }

function issue(number: number, labels: string[], extra: Partial<BoardIssue> = {}): BoardIssue {
  return {
    number,
    state: 'open',
    title: `Task ${number}`,
    body: null,
    labels: labels.map((name) => ({ name })),
    ...extra,
  }
}

function closed(number: number, closedAt: string): BoardIssue {
  return issue(number, ['planned'], { state: 'closed', closedAt })
}

function verdictComment(action: string, round = 1, reactions: { user: { login: string }; content: string }[] = []) {
  return {
    id: round,
    body: `<!-- factory:shadow -->\n<!-- factory:shadow-data {"round":${round},"level":"Low","action":"${action}"} -->`,
    user: bot,
    reactions,
  }
}

function pr(number: number, task: number, extra: Partial<BoardPr> = {}): BoardPr {
  return { number, branch: `factory/${task}-x`, body: null, author: bot.login, comments: [], ...extra }
}

function board(input: Partial<ProjectBoardInput> = {}) {
  return projectBoard({ repo, openIssues: [], closedIssues: [], prs: [], ...input })
}

function column(model: ReturnType<typeof board>, id: string) {
  return model.columns.find((c) => c.id === id)?.tasks.map((t) => t.number)
}

describe('projectBoard', () => {
  it('assigns tasks to columns with boardColumn in board order', () => {
    const model = board({
      openIssues: [
        issue(1, ['ready']),
        issue(2, ['queued']),
        issue(3, ['needs-approval']),
        issue(4, ['blocked', 'question']),
        issue(5, ['blocked']),
        issue(6, ['planned']),
        issue(7, ['planned']),
        issue(8, ['planned']),
        issue(9, []),
      ],
      prs: [pr(70, 7), pr(80, 8, { comments: [verdictComment('merge')] })],
    })
    expect(model.columns.map((c) => c.title)).toEqual(BOARD_COLUMNS.map((c) => c.title))
    expect(column(model, 'ready')).toEqual([1])
    expect(column(model, 'queued')).toEqual([2])
    expect(column(model, 'needs-approval')).toEqual([3])
    expect(column(model, 'your-decision')).toEqual([4, 8])
    expect(column(model, 'blocked')).toEqual([5])
    expect(column(model, 'in-progress')).toEqual([7])
    expect(column(model, 'new')).toEqual([6])
    const all = model.columns.flatMap((c) => c.tasks.map((t) => t.number))
    expect(all).not.toContain(9)
    expect(new Set(all).size).toBe(all.length)
  })

  it('returns eight empty columns for a board without tasks', () => {
    const model = board()
    expect(model.columns.map((c) => c.title)).toEqual([
      'Nowe',
      'Gotowe',
      'Czeka na zgodę',
      'W kolejce',
      'W toku',
      'Twoja decyzja',
      'Zablokowane',
      'Zrobione',
    ])
    expect(model.columns.every((c) => c.tasks.length === 0)).toBe(true)
  })

  it('task details: task without a PR has number, title and url only', () => {
    const model = board({ openIssues: [issue(12, ['queued'])] })
    expect(model.columns[3]?.tasks).toEqual([
      { number: 12, title: 'Task 12', url: 'https://github.com/owner/repo/issues/12' },
    ])
  })

  it('task details: PR with a verdict gives level, verdict text, rating and round', () => {
    const model = board({
      openIssues: [issue(12, ['planned'])],
      prs: [pr(20, 12, { comments: [verdictComment('merge', 2, [{ user: { login: 'owner' }, content: '+1' }])] })],
    })
    expect(model.columns.find((c) => c.id === 'your-decision')?.tasks[0]).toMatchObject({
      number: 12,
      level: 'Low',
      verdict: 'scaliłaby',
      rating: 'agree',
      round: 2,
    })
  })

  it('task details: escalate and split have texts, unknown action has none', () => {
    const verdictOf = (action: string) => {
      const model = board({
        openIssues: [issue(1, ['planned'])],
        prs: [pr(2, 1, { comments: [verdictComment(action)] })],
      })
      return model.columns.flatMap((c) => c.tasks)[0]?.verdict
    }
    expect(verdictOf('escalate')).toBe('do Ciebie')
    expect(verdictOf('split')).toBe('do podziału')
    expect(verdictOf('other')).toBeUndefined()
  })

  it('task details: cost sums usage blocks from the PR body and comments', () => {
    const usage = (cost: number) => `<!-- factory:usage [{"stage":"s","cost_usd":${cost}}] -->`
    const withCost = board({
      openIssues: [issue(1, ['planned'])],
      prs: [pr(2, 1, { body: usage(0.5), comments: [{ id: 5, body: usage(1.25), user: bot }] })],
    })
    expect(withCost.columns.flatMap((c) => c.tasks)[0]?.cost).toBe(1.75)
    const without = board({ openIssues: [issue(1, ['planned'])], prs: [pr(2, 1)] })
    expect(without.columns.flatMap((c) => c.tasks)[0]).not.toHaveProperty('cost')
  })

  it('done column: no closed tasks gives an empty list, zero and the closed issues url', () => {
    const model = board()
    expect(model.done).toEqual({
      tasks: [],
      total: 0,
      closedUrl: 'https://github.com/owner/repo/issues?q=is%3Aissue+is%3Aclosed',
    })
  })

  it('done column: three closed tasks, latest closed first', () => {
    const model = board({
      closedIssues: [
        closed(1, '2026-12-01T00:00:00Z'),
        closed(2, '2026-12-03T00:00:00Z'),
        closed(3, '2026-12-02T00:00:00Z'),
      ],
    })
    expect(model.done.tasks.map((t) => t.number)).toEqual([2, 3, 1])
    expect(model.done.total).toBe(3)
    expect(column(model, 'done')).toEqual([2, 3, 1])
  })

  it('done column: seven closed tasks give the 5 latest and total 7', () => {
    const closedIssues = Array.from({ length: 7 }, (_, i) => closed(i + 1, `2026-12-0${i + 1}T00:00:00Z`))
    const model = board({ closedIssues })
    expect(model.done.tasks.map((t) => t.number)).toEqual([7, 6, 5, 4, 3])
    expect(model.done.total).toBe(7)
  })

  it('done tasks take details from the journal', () => {
    const row = (issueNumber: number, extra = {}) => ({
      issue: issueNumber,
      title: 'T',
      state: 'scalony',
      rounds: 1,
      stages: { planner: 0.5, implementer: 0.46 },
      ...extra,
    })
    const model = board({
      closedIssues: [
        closed(1, '2026-12-03T00:00:00Z'),
        closed(2, '2026-12-02T00:00:00Z'),
        closed(3, '2026-12-01T00:00:00Z'),
      ],
      journal: {
        status: 'present',
        line: { stopped: false },
        lineProblems: [],
        tasks: [
          row(1, { level: 'Low', verdict: 'merge', rating: 'up' }),
          row(2, { level: 'High', verdict: 'escalate', rating: 'down' }),
        ],
      },
    })
    expect(model.done.tasks[0]).toMatchObject({ level: 'Low', verdict: 'scaliłaby', rating: 'agree', cost: 0.96 })
    expect(model.done.tasks[1]).toMatchObject({ level: 'High', verdict: 'do Ciebie', rating: 'disagree' })
    expect(model.done.tasks[2]).toEqual({ number: 3, title: 'Task 3', url: 'https://github.com/owner/repo/issues/3' })
  })

  it('done tasks map the journal verdict wording and split', () => {
    const row = (issueNumber: number, verdict: string) => ({
      issue: issueNumber,
      title: 'T',
      state: 'scalony',
      rounds: 1,
      stages: {},
      verdict,
    })
    const model = board({
      closedIssues: [
        closed(1, '2026-12-04T00:00:00Z'),
        closed(2, '2026-12-03T00:00:00Z'),
        closed(3, '2026-12-02T00:00:00Z'),
        closed(4, '2026-12-01T00:00:00Z'),
      ],
      journal: {
        status: 'present',
        line: { stopped: false },
        lineProblems: [],
        tasks: [row(1, 'scaliłaby'), row(2, 'eskalowałaby'), row(3, 'split'), row(4, 'unknown')],
      },
    })
    expect(model.done.tasks.map((t) => t.verdict)).toEqual(['scaliłaby', 'do Ciebie', 'do podziału', undefined])
  })

  it('open tasks get a badge and a status from labels and column', () => {
    const model = board({
      openIssues: [
        issue(1, ['idea']),
        issue(2, ['planned']),
        issue(3, ['ready']),
        issue(4, ['needs-approval']),
        issue(5, ['blocked', 'question']),
        issue(6, ['ready', 'factory:paused']),
        issue(7, ['queued']),
      ],
    })
    const tasks = new Map(model.columns.flatMap((c) => c.tasks).map((t) => [t.number, t]))
    expect(tasks.get(1)).toMatchObject({ badge: 'notatka' })
    expect(tasks.get(1)).not.toHaveProperty('status')
    expect(tasks.get(2)).toMatchObject({ badge: 'spec' })
    expect(tasks.get(3)).toMatchObject({ status: 'czeka na plan' })
    expect(tasks.get(3)).not.toHaveProperty('badge')
    expect(tasks.get(4)).toMatchObject({ status: 'czeka na Twoją zgodę' })
    expect(tasks.get(5)).toMatchObject({ badge: 'Pytanie do Ciebie', status: 'plan czeka na odpowiedź' })
    expect(tasks.get(6)).toMatchObject({ status: 'czeka na wznowienie taśmy' })
    expect(tasks.get(7)).not.toHaveProperty('status')
  })

  it('done tasks have no details without a journal', () => {
    const model = board({ closedIssues: [closed(1, '2026-12-01T00:00:00Z')], journal: { status: 'missing' } })
    expect(Object.keys(model.done.tasks[0] ?? {}).sort()).toEqual(['number', 'title', 'url'])
  })

  it('new task shows its age in days from created_at', () => {
    const now = new Date('2026-12-05T12:00:00Z')
    const model = board({
      now,
      openIssues: [
        issue(1, ['idea'], { createdAt: '2026-12-02T08:00:00Z' }),
        issue(2, ['idea'], { createdAt: '2026-12-04T08:00:00Z' }),
        issue(3, ['idea'], { createdAt: '2026-12-05T08:00:00Z' }),
        issue(4, ['idea']),
      ],
    })
    expect(model.columns.find((c) => c.id === 'new')?.tasks.map((t) => t.status)).toEqual([
      'od 3 dni',
      'od 1 dnia',
      undefined,
      undefined,
    ])
  })

  it('queued task waits for an open task from "Zależy od"', () => {
    const body = '## Projekt: a/b\n\n## Zależy od: #38\n'
    const model = board({
      openIssues: [issue(42, ['queued'], { body }), issue(38, ['queued', 'planned'])],
    })
    expect(model.columns.find((c) => c.id === 'queued')?.tasks.find((t) => t.number === 42)?.waitsFor).toBe(38)
    const done = board({ openIssues: [issue(42, ['queued'], { body })] })
    expect(done.columns.find((c) => c.id === 'queued')?.tasks[0]?.waitsFor).toBeUndefined()
  })

  it('line status from lineStatus', () => {
    const stopped = issue(30, ['factory:stopped'], { title: 'Stop: przegląd' })
    expect(board({ openIssues: [stopped] }).line).toEqual({ kind: 'stopped', reason: 'Stop: przegląd' })
    expect(board({ openIssues: [issue(1, ['ready'])] }).line).toEqual({ kind: 'running' })
  })
})
