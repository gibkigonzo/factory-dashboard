import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, describe, expect, it } from 'vitest'
import { fetchProjectBoard } from './fetchProjectBoard'

const repo = 'owner/repo'
const bot = { login: 'github-actions[bot]' }

interface Call {
  path: string
  query: [string, string][]
}

let calls: Call[] = []

function mockGithub(answers: Record<string, unknown>): void {
  calls = []
  mockIPC((_command, args) => {
    const request = (args as { request: { path: string; query?: [string, string][] } }).request
    calls.push({ path: request.path, query: request.query ?? [] })
    if (request.path === `/repos/${repo}/issues`) {
      const state = request.query?.find(([k]) => k === 'state')?.[1]
      return { status: 200, body: answers[`issues:${state}`] ?? [] }
    }
    if (request.path === `/repos/${repo}/pulls` && !(request.path in answers)) return { status: 200, body: [] }
    if (request.path in answers) return { status: 200, body: answers[request.path] }
    return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
  })
}

const issueItem = (number: number, labels: string[], state = 'open', extra = {}) => ({
  number,
  state,
  title: `Task ${number}`,
  body: null,
  updated_at: '2026-12-01T00:00:00Z',
  closed_at: state === 'closed' ? '2026-12-02T00:00:00Z' : null,
  labels: labels.map((name) => ({ name })),
  ...extra,
})

const pull = (number: number, ref: string) => ({ number, body: null, head: { ref }, user: bot })

describe('fetchProjectBoard', () => {
  afterEach(() => {
    clearMocks()
  })

  it('reads open and closed issues and open PRs of the repo', async () => {
    mockGithub({})
    await fetchProjectBoard(repo)
    const issueCalls = calls.filter((c) => c.path === `/repos/${repo}/issues`)
    expect(issueCalls.map((c) => c.query.find(([k]) => k === 'state')?.[1]).sort()).toEqual(['closed', 'open'])
    expect(calls.some((c) => c.path === `/repos/${repo}/pulls`)).toBe(true)
  })

  it('asks for closed issues newest-updated first', async () => {
    mockGithub({})
    await fetchProjectBoard(repo)
    const issueCalls = calls.filter((c) => c.path === `/repos/${repo}/issues`)
    const closed = issueCalls.find((c) => c.query.some(([k, v]) => k === 'state' && v === 'closed'))
    expect(closed?.query).toEqual(
      expect.arrayContaining([
        ['sort', 'updated'],
        ['direction', 'desc'],
      ]),
    )
  })

  it('PR from a factory branch gives its task a verdict', async () => {
    mockGithub({
      'issues:open': [issueItem(12, ['planned'])],
      [`/repos/${repo}/pulls`]: [pull(20, 'factory/12-x')],
      [`/repos/${repo}/issues/20/comments`]: [
        {
          id: 1,
          body: '<!-- factory:shadow -->\n<!-- factory:shadow-data {"round":1,"level":"Low","action":"merge"} -->',
          user: bot,
        },
      ],
    })
    const board = await fetchProjectBoard(repo)
    expect(board.columns.find((c) => c.id === 'your-decision')?.tasks[0]).toMatchObject({
      number: 12,
      verdict: 'scaliłaby',
    })
  })

  it('PR from another branch does not fetch comments', async () => {
    mockGithub({
      'issues:open': [issueItem(12, ['planned'])],
      [`/repos/${repo}/pulls`]: [pull(21, 'feature/x')],
    })
    const board = await fetchProjectBoard(repo)
    expect(calls.some((c) => c.path.endsWith('/comments'))).toBe(false)
    expect(board.columns.find((c) => c.id === 'new')?.tasks.map((t) => t.number)).toEqual([12])
  })

  it('pull requests listed among issues are skipped', async () => {
    mockGithub({
      'issues:open': [issueItem(20, ['planned'], 'open', { pull_request: {} })],
      'issues:closed': [
        issueItem(21, ['planned'], 'closed', { pull_request: {} }),
        issueItem(5, ['planned'], 'closed'),
      ],
    })
    const board = await fetchProjectBoard(repo)
    expect(board.columns.flatMap((c) => c.tasks).map((t) => t.number)).toEqual([5])
    expect(board.done.total).toBe(1)
  })

  it('maps closed_at of closed issues so the latest closed come first', async () => {
    mockGithub({
      'issues:closed': [
        issueItem(1, ['planned'], 'closed', { closed_at: '2026-11-01T00:00:00Z' }),
        issueItem(2, ['planned'], 'closed', { closed_at: '2026-11-05T00:00:00Z' }),
      ],
    })
    const board = await fetchProjectBoard(repo)
    expect(board.done.tasks.map((t) => t.number)).toEqual([2, 1])
  })

  it('reads every page of closed issues, so the total counts all of them', async () => {
    const total = 1250
    const all = Array.from({ length: total }, (_, i) => issueItem(i + 1, ['planned'], 'closed'))
    calls = []
    mockIPC((_command, args) => {
      const request = (args as { request: { path: string; query?: [string, string][] } }).request
      const q = request.query ?? []
      calls.push({ path: request.path, query: q })
      if (request.path === `/repos/${repo}/issues`) {
        const state = q.find(([k]) => k === 'state')?.[1]
        const page = Number(q.find(([k]) => k === 'page')?.[1] ?? '1')
        return { status: 200, body: state === 'closed' ? all.slice((page - 1) * 100, page * 100) : [] }
      }
      if (request.path.includes('/contents/'))
        return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
      return { status: 200, body: [] }
    })
    const board = await fetchProjectBoard(repo)
    expect(board.done.total).toBe(total)
    const closedCalls = calls.filter((c) => c.query.some(([k, v]) => k === 'state' && v === 'closed'))
    expect(closedCalls).toHaveLength(13)
  })

  it('reads the journal from the factory-journal branch for details of closed tasks', async () => {
    const journal = JSON.stringify({
      stopped: null,
      rows: [
        {
          issue: 1,
          title: 'T',
          state: 'scalony',
          level: 'Low',
          verdict: 'merge',
          rating: 'up',
          rounds: 1,
          stages: { a: 0.5, b: 0.25 },
        },
      ],
    })
    mockGithub({
      'issues:closed': [issueItem(1, ['planned'], 'closed')],
      [`/repos/${repo}/contents/journal.json`]: { content: btoa(journal), encoding: 'base64' },
    })
    const board = await fetchProjectBoard(repo)
    const call = calls.find((c) => c.path === `/repos/${repo}/contents/journal.json`)
    expect(call?.query).toEqual([['ref', 'factory-journal']])
    expect(board.done.tasks[0]).toMatchObject({ level: 'Low', verdict: 'scaliłaby', rating: 'agree', cost: 0.75 })
  })

  it('a missing journal means closed tasks without details', async () => {
    mockGithub({ 'issues:closed': [issueItem(1, ['planned'], 'closed')] })
    const board = await fetchProjectBoard(repo)
    expect(board.done.tasks[0]).toEqual({ number: 1, title: 'Task 1', url: `https://github.com/${repo}/issues/1` })
  })

  it('other HTTP error rejects the whole call', async () => {
    mockIPC(() => Promise.reject({ kind: 'http', message: 'Błąd GitHuba', status: 500 }))
    await expect(fetchProjectBoard(repo)).rejects.toMatchObject({ status: 500 })
  })
})
