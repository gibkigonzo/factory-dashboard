import { describe, expect, it } from 'vitest'
import { costText, parseLineProblems, parseUsage, taskCost } from './costs'

describe('costText', () => {
  it('formats dollars with a Polish decimal comma', () => {
    expect(costText(0.62)).toBe('$0,62')
    expect(costText(1.94)).toBe('$1,94')
    expect(costText(0.5)).toBe('$0,50')
  })
})

const pr = { repo: 'o/r', number: 7 }
const bot = { login: 'github-actions[bot]' }
const mallory = { login: 'mallory' }
const comments = [{ id: 1, body: '<!-- factory:usage [{"stage":"review","cost_usd":0.5}] -->', user: bot }]

describe('parseUsage', () => {
  it('reads usage records from PR body and comments with source', () => {
    const body = '<!-- factory:usage [{"stage":"plan","cost_usd":1.25}] -->'
    const { value, problems } = parseUsage(pr, { body, user: bot }, comments)
    expect(problems).toEqual([])
    expect(value).toEqual([
      { stage: 'plan', cost: 1.25, source: 'pr-body', pr: 7 },
      { stage: 'review', cost: 0.5, source: 'comment', pr: 7 },
    ])
  })

  it('invalid usage block does not stop other blocks of the PR', () => {
    const body = '<!-- factory:usage [oops -->\n<!-- factory:usage [{"stage":"plan","cost_usd":1}] -->'
    const { value, problems } = parseUsage(pr, { body, user: bot }, [])
    expect(value).toHaveLength(1)
    expect(problems).toHaveLength(1)
    expect(problems[0]?.source.number).toBe(7)
  })

  it('usage block in a comment from another author gives no record and reports a problem with PR number and login', () => {
    const block = '<!-- factory:usage [{"stage":"review","cost_usd":0.5}] -->'
    const { value, problems } = parseUsage(pr, { body: '', user: bot }, [{ id: 1, body: block, user: mallory }])
    expect(value).toEqual([])
    expect(problems).toHaveLength(1)
    expect(problems[0]?.source).toMatchObject({ kind: 'pr', number: 7 })
    expect(problems[0]?.reason).toContain('mallory')
  })

  it('PR body authored by someone other than github-actions[bot] gives no usage records', () => {
    const block = '<!-- factory:usage [{"stage":"plan","cost_usd":1}] -->'
    const { value, problems } = parseUsage(pr, { body: block, user: mallory }, [])
    expect(value).toEqual([])
    expect(problems).toHaveLength(1)
  })
})

describe('parseUsage reads usage of ready-data', () => {
  const ready = (user: { login: string }, usage = '"usage":[{"stage":"review","cost_usd":0.28}],') => ({
    id: 2,
    body: `<!-- factory:ready -->\n<!-- factory:ready-data {${usage}"level":"Medium","action":"review"} -->`,
    user,
  })

  it('adds usage of a trusted ready comment', () => {
    const body = '<!-- factory:usage [{"stage":"plan","cost_usd":0.8}] -->'
    const { value, problems } = parseUsage(pr, { body, user: bot }, [ready(bot)])
    expect(problems).toEqual([])
    expect(value.reduce((sum, r) => sum + r.cost, 0)).toBeCloseTo(1.08)
  })

  it('ready-data without usage adds nothing and is no problem', () => {
    const { value, problems } = parseUsage(pr, { body: '', user: bot }, [ready(bot, '')])
    expect(value).toEqual([])
    expect(problems).toEqual([])
  })

  it('usage of ready-data from another author is not counted', () => {
    const { value } = parseUsage(pr, { body: '', user: bot }, [ready(mallory)])
    expect(value).toEqual([])
  })
})

describe('taskCost', () => {
  const usage = (cost: number) => '<!-- factory:usage [{"stage":"x","cost_usd":' + String(cost) + '}] -->'
  const issueComments = [{ id: 1, body: usage(0.5), user: bot }]

  it('sums issue comments, PR body and PR comments', () => {
    const total = taskCost(
      'o/r',
      { number: 5, comments: issueComments },
      { number: 7, body: { body: usage(0.1), user: bot }, comments: [{ id: 2, body: usage(0.02), user: bot }] },
    )
    expect(total).toBeCloseTo(0.62)
  })

  it('works without a PR', () => {
    expect(taskCost('o/r', { number: 5, comments: issueComments }, null)).toBeCloseTo(0.5)
  })

  it('is null without usage blocks or with only a foreign author', () => {
    expect(taskCost('o/r', { number: 5, comments: [] }, null)).toBeNull()
    expect(taskCost('o/r', { number: 5, comments: [{ id: 1, body: usage(1), user: mallory }] }, null)).toBeNull()
  })

  it('counts ready-data usage of a PR comment', () => {
    const ready = '<!-- factory:ready-data {"usage":[{"stage":"review","cost_usd":0.28}]} -->'
    const total = taskCost(
      'o/r',
      { number: 5, comments: [] },
      { number: 7, body: { body: '', user: bot }, comments: [{ id: 3, body: ready, user: bot }] },
    )
    expect(total).toBeCloseTo(0.28)
  })
})

describe('parseLineProblems', () => {
  it('line-problem block in a comment from another author gives no line problem and reports a problem with PR number and login', () => {
    const text = '<!-- factory:line-problem {"stage":"build","problem":"x","at":"2026-01-02T03:04:05Z"} -->'
    const { value, problems } = parseLineProblems(pr, { body: '', user: bot }, [{ id: 1, body: text, user: mallory }])
    expect(value).toEqual([])
    expect(problems).toHaveLength(1)
    expect(problems[0]?.source).toMatchObject({ kind: 'pr', number: 7 })
    expect(problems[0]?.reason).toContain('mallory')
  })

  it('reads line problem with stage, description and time', () => {
    const body = '<!-- factory:line-problem {"stage":"build","problem":"lint fails","at":"2026-01-02T03:04:05Z"} -->'
    const { value } = parseLineProblems(pr, { body, user: bot }, [])
    expect(value).toEqual([
      {
        stage: 'build',
        description: 'lint fails',
        at: '2026-01-02T03:04:05Z',
        source: 'pr-body',
        pr: 7,
      },
    ])
  })
})
