import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, describe, expect, it } from 'vitest'
import { fetchTask } from './fetchTask'

const REPO = 'wlasciciel/app'
const bot = (id: number, body: string) => ({ id, body, user: { login: 'github-actions[bot]' } })

function mockGithub(routes: Record<string, unknown>) {
  mockIPC((_command, args) => {
    const { path } = (args as { request: { path: string } }).request
    const route = routes[path]
    if (route === undefined) return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
    if (route instanceof Error) return Promise.reject({ kind: 'network', message: 'Brak sieci' })
    return { status: 200, body: route }
  })
}

const issue = { number: 5, state: 'open', title: 'Tytuł', body: '## Cel\nCel zadania', labels: [] }

describe('fetchTask', () => {
  afterEach(() => clearMocks())

  it('builds the task from the issue, the factory PR and comments', async () => {
    mockGithub({
      [`/repos/${REPO}/issues/5`]: issue,
      [`/repos/${REPO}/pulls`]: [
        { number: 20, head: { ref: 'feature/x' } },
        { number: 21, head: { ref: 'factory/5-tytul' } },
      ],
      [`/repos/${REPO}/issues/5/comments`]: [],
      [`/repos/${REPO}/issues/21/comments`]: [
        bot(8, '<!-- factory:screenshots -->'),
        bot(9, `https://github.com/${REPO}/actions/runs/77`),
      ],
    })
    expect(await fetchTask(REPO, 5)).toEqual({
      number: 5,
      title: 'Tytuł',
      issueUrl: `https://github.com/${REPO}/issues/5`,
      spec: { goal: 'Cel zadania', criteria: [] },
      plan: null,
      labels: [],
      open: true,
      attention: null,
      risk: null,
      followUps: [],
      pr: { number: 21, url: `https://github.com/${REPO}/pull/21`, open: false, round: null },
      review: null,
      screenshotsUrl: `https://github.com/${REPO}/pull/21#issuecomment-8`,
      runLogUrl: `https://github.com/${REPO}/actions/runs/77`,
      cost: null,
    })
  })

  it('cost sums usage of issue comments, PR body and PR comments', async () => {
    const usage = (cost: number) => '<!-- factory:usage [{"stage":"x","cost_usd":' + String(cost) + '}] -->'
    mockGithub({
      [`/repos/${REPO}/issues/5`]: issue,
      [`/repos/${REPO}/pulls`]: [
        { number: 21, head: { ref: 'factory/5-tytul' }, body: usage(0.1), user: { login: 'github-actions[bot]' } },
      ],
      [`/repos/${REPO}/issues/5/comments`]: [bot(1, usage(0.5))],
      [`/repos/${REPO}/issues/21/comments`]: [bot(2, usage(0.02))],
    })
    expect((await fetchTask(REPO, 5))?.cost).toBeCloseTo(0.62)
  })

  it('round from PR labels and review from the ready comment', async () => {
    mockGithub({
      [`/repos/${REPO}/issues/5`]: issue,
      [`/repos/${REPO}/pulls`]: [
        {
          number: 21,
          head: { ref: 'factory/5-tytul' },
          labels: [{ name: 'factory:round-1' }, { name: 'factory:round-2' }],
        },
      ],
      [`/repos/${REPO}/issues/5/comments`]: [],
      [`/repos/${REPO}/issues/21/comments`]: [
        bot(3, '<!-- factory:ready -->\n<!-- factory:ready-data {"round":2,"level":"High","action":"split"} -->'),
      ],
    })
    const task = await fetchTask(REPO, 5)
    expect(task?.pr?.round).toBe(2)
    expect(task?.review).toEqual({ level: 'High', action: 'split' })
  })

  it('has no PR and no links without a factory branch', async () => {
    mockGithub({
      [`/repos/${REPO}/issues/5`]: issue,
      [`/repos/${REPO}/pulls`]: [],
      [`/repos/${REPO}/issues/5/comments`]: [],
    })
    const task = await fetchTask(REPO, 5)
    expect(task).toMatchObject({ pr: null, screenshotsUrl: null, runLogUrl: null })
  })

  it('returns null for a missing issue and for a pull request', async () => {
    mockGithub({ [`/repos/${REPO}/pulls`]: [] })
    expect(await fetchTask(REPO, 5)).toBeNull()
    mockGithub({ [`/repos/${REPO}/issues/5`]: { ...issue, pull_request: {} }, [`/repos/${REPO}/pulls`]: [] })
    expect(await fetchTask(REPO, 5)).toBeNull()
  })

  it('attention from labels and issue comments', async () => {
    const question = { stage: 'plan', command: '/plan', questions: [{ question: 'Co?', options: ['A1', 'B1'] }] }
    const reason = { stage: 'implement', reason: 'Brak klucza' }
    const comments = [
      bot(3, `<!-- factory:question ${JSON.stringify(question)} -->`),
      bot(4, `<!-- factory:blocked-reason ${JSON.stringify(reason)} -->`),
    ]
    const attention = async (labels: string[]) => {
      mockGithub({
        [`/repos/${REPO}/issues/5`]: { ...issue, labels: labels.map((name) => ({ name })) },
        [`/repos/${REPO}/pulls`]: [],
        [`/repos/${REPO}/issues/5/comments`]: comments,
      })
      return (await fetchTask(REPO, 5))?.attention
    }
    expect(await attention(['blocked', 'question'])).toMatchObject({ kind: 'question', question: { stage: 'plan' } })
    expect(await attention(['blocked'])).toEqual({ kind: 'blocked', block: reason })
    expect(await attention(['planned'])).toBeNull()
  })

  it('reads the plan from issue comments', async () => {
    const plan = { summary: 'Plan', size: { lines: 10, files: 2 }, expected_level: 'Low', decisions: [] }
    mockGithub({
      [`/repos/${REPO}/issues/5`]: issue,
      [`/repos/${REPO}/pulls`]: [],
      [`/repos/${REPO}/issues/5/comments`]: [
        bot(3, '<!-- factory:plan -->\n```json\n' + JSON.stringify(plan) + '\n```'),
      ],
    })
    expect((await fetchTask(REPO, 5))?.plan).toEqual({
      summary: 'Plan',
      size: { lines: 10, files: 2 },
      level: 'Low',
      decisions: [],
      dependencies: [],
    })
  })

  const riskReport =
    '<!-- factory:report -->\n<!-- factory:risk-data ' +
    JSON.stringify({
      level: 'Low',
      rules: [{ rule: 'size', name: 'Rozmiar', level: 'Low', reasons: ['ok'] }],
      top: 'Mały',
    }) +
    ' -->'

  it('task with PR has the risk assessment', async () => {
    mockGithub({
      [`/repos/${REPO}/issues/5`]: issue,
      [`/repos/${REPO}/pulls`]: [{ number: 21, head: { ref: 'factory/5-tytul' } }],
      [`/repos/${REPO}/issues/5/comments`]: [],
      [`/repos/${REPO}/issues/21/comments`]: [bot(4, riskReport)],
    })
    expect((await fetchTask(REPO, 5))?.risk).toMatchObject({ level: 'Low', top: 'Mały' })
  })

  const followUpReport =
    '<!-- factory:report -->\n<!-- factory:follow-up ' +
    JSON.stringify([{ perspective: 'security', level: 'medium', summary: 'Uwaga' }]) +
    ' -->'

  it('follow-ups: open PR with a report has them, closed PR or no PR has none', async () => {
    const scenario = (pulls: unknown[]) =>
      mockGithub({
        [`/repos/${REPO}/issues/5`]: issue,
        [`/repos/${REPO}/pulls`]: pulls,
        [`/repos/${REPO}/issues/5/comments`]: [bot(3, followUpReport)],
        [`/repos/${REPO}/issues/21/comments`]: [bot(4, followUpReport)],
      })
    scenario([{ number: 21, state: 'open', head: { ref: 'factory/5-tytul' } }])
    expect((await fetchTask(REPO, 5))?.followUps).toEqual([
      { perspective: 'security', level: 'medium', summary: 'Uwaga' },
    ])
    scenario([{ number: 21, state: 'closed', head: { ref: 'factory/5-tytul' } }])
    expect((await fetchTask(REPO, 5))?.followUps).toEqual([])
    scenario([])
    expect((await fetchTask(REPO, 5))?.followUps).toEqual([])
  })

  it('task without PR has no risk assessment', async () => {
    mockGithub({
      [`/repos/${REPO}/issues/5`]: issue,
      [`/repos/${REPO}/pulls`]: [],
      [`/repos/${REPO}/issues/5/comments`]: [bot(4, riskReport)],
    })
    expect((await fetchTask(REPO, 5))?.risk).toBeNull()
  })

  it('pr.open', async () => {
    const open = async (state: string) => {
      mockGithub({
        [`/repos/${REPO}/issues/5`]: issue,
        [`/repos/${REPO}/pulls`]: [{ number: 21, state, head: { ref: 'factory/5-tytul' } }],
        [`/repos/${REPO}/issues/5/comments`]: [],
        [`/repos/${REPO}/issues/21/comments`]: [],
      })
      return (await fetchTask(REPO, 5))?.pr?.open
    }
    expect(await open('open')).toBe(true)
    expect(await open('closed')).toBe(false)
  })

  it('rejects on a network error', async () => {
    mockGithub({ [`/repos/${REPO}/issues/5`]: new Error('x'), [`/repos/${REPO}/pulls`]: [] })
    await expect(fetchTask(REPO, 5)).rejects.toMatchObject({ kind: 'network' })
  })
})
