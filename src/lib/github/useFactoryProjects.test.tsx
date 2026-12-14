import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { createQueryWrapper } from '../../__tests__/queryClient'
import { projectResponses } from '../../mocks/fixtures'
import { useFactoryProjects } from './useFactoryProjects'

function renderFactoryProjects() {
  return renderHook(() => useFactoryProjects(), { wrapper: createQueryWrapper() })
}

type Answers = Record<string, unknown>
type Reject = (path: string) => unknown

interface Call {
  path: string
  query: [string, string][]
}

let calls: Call[] = []

function queryOf(path: string): Record<string, string> {
  return Object.fromEntries(calls.filter((c) => c.path === path).flatMap((c) => c.query))
}

function mockGithub(answers: Answers = projectResponses, reject?: Reject): void {
  calls = []
  mockIPC((command, args) => {
    if (command !== 'github_request') throw new Error(`Unexpected command ${command}`)
    const request = (args as { request: { path: string; query?: [string, string][] } }).request
    const path = request.path
    calls.push({ path, query: request.query ?? [] })
    const error = reject?.(path)
    if (error !== undefined) return Promise.reject(error)
    if (path in answers) return { status: 200, body: answers[path] }
    return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
  })
}

describe('useFactoryProjects', () => {
  afterEach(() => {
    clearMocks()
  })

  it('returns only repos with the factory pipeline workflow', async () => {
    mockGithub()
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const repos = result.current.data?.map((card) => card.repo).sort()
    // delta has another workflow and epsilon has no workflows directory (404).
    expect(repos).toEqual(['wlasciciel/alpha', 'wlasciciel/beta', 'wlasciciel/gamma'])
  })

  it('puts the project waiting for your decision first even when another has newer activity', async () => {
    // Input order is reversed, so the result is not already in the expected order.
    const repos = (projectResponses['/user/repos'] as { full_name: string; pushed_at: string }[])
      .map((r) => (r.full_name === 'wlasciciel/gamma' ? { ...r, pushed_at: '2027-01-01T00:00:00Z' } : r))
      .reverse()
    mockGithub({ ...projectResponses, '/user/repos': repos })
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const cards = result.current.data ?? []
    const gamma = cards.find((c) => c.repo === 'wlasciciel/gamma')
    expect(gamma?.lastActivity).toBe('2027-01-01T00:00:00.000Z')
    expect(gamma?.counters.yourDecision).toBe(0)
    expect(cards[0]?.repo).toBe('wlasciciel/alpha')
  })

  it('returns an empty list when the account has no repos', async () => {
    mockGithub({ '/user/repos': [] })
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('returns a card per project', async () => {
    // Input order is the reverse of the expected one, so the test fails without sorting.
    const repos = [...(projectResponses['/user/repos'] as unknown[])].reverse()
    mockGithub({ ...projectResponses, '/user/repos': repos })
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const cards = result.current.data ?? []
    // alpha waits for the owner's decision, so it is first.
    expect(cards.map((c) => c.repo)).toEqual(['wlasciciel/alpha', 'wlasciciel/beta', 'wlasciciel/gamma'])
    const [alpha, beta, gamma] = cards
    expect(alpha?.line).toEqual({ kind: 'running' })
    expect(alpha?.counters).toEqual({ inProgress: 1, yourDecision: 1, blocked: 1 })
    expect(alpha?.lastActivity).toBe('2026-12-02T08:00:00.000Z')
    expect(alpha).not.toHaveProperty('gate')
    expect(beta?.line).toEqual({ kind: 'stopped', reason: 'Stop: przegląd kosztów' })
    expect(gamma?.line.kind).toBe('limit')
  })

  it('skips archived repos entirely', async () => {
    mockGithub()
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.map((c) => c.repo)).not.toContain('wlasciciel/zeta')
    expect(calls.some((c) => c.path.startsWith('/repos/wlasciciel/zeta/'))).toBe(false)
  })

  it('does not fetch comments for a PR from a non-factory branch', async () => {
    mockGithub()
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(calls.some((c) => c.path === '/repos/wlasciciel/gamma/issues/30/comments')).toBe(false)
    expect(calls.some((c) => c.path === '/repos/wlasciciel/alpha/issues/22/comments')).toBe(true)
  })

  it('requests the journal from the factory-journal ref and lists open items per page', async () => {
    mockGithub()
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(queryOf('/repos/wlasciciel/alpha/contents/journal.json')).toEqual({ ref: 'factory-journal' })
    expect(queryOf('/repos/wlasciciel/alpha/issues')).toEqual({ state: 'open', per_page: '100', page: '1' })
    expect(queryOf('/repos/wlasciciel/alpha/pulls')).toEqual({ state: 'open', per_page: '100' })
    expect(queryOf('/repos/wlasciciel/alpha/issues/22/comments')).toEqual({ per_page: '100' })
    expect(queryOf('/user/repos')).toEqual({ per_page: '100', sort: 'pushed' })
  })

  it('fetches further issue pages when the first page is full', async () => {
    const issuesPath = '/repos/wlasciciel/alpha/issues'
    const firstPage = Array.from({ length: 100 }, (_, i) => ({
      number: 1000 + i,
      state: 'open',
      title: `PR ${i}`,
      body: null,
      updated_at: '2026-12-01T00:00:00Z',
      labels: [],
      pull_request: {},
    }))
    const base = projectResponses as Record<string, unknown>
    mockIPC((_command, args) => {
      const request = (args as { request: { path: string; query?: [string, string][] } }).request
      calls.push({ path: request.path, query: request.query ?? [] })
      if (request.path === issuesPath) {
        const page = request.query?.find(([k]) => k === 'page')?.[1]
        return { status: 200, body: page === '1' ? firstPage : base[issuesPath] }
      }
      if (request.path in base) return { status: 200, body: base[request.path] }
      return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
    })
    calls = []
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const pages = calls.filter((c) => c.path === issuesPath).map((c) => c.query.find(([k]) => k === 'page')?.[1])
    expect(pages).toEqual(['1', '2'])
    const alpha = result.current.data?.find((c) => c.repo === 'wlasciciel/alpha')
    expect(alpha?.counters).toEqual({ inProgress: 1, yourDecision: 1, blocked: 1 })
  })

  it('missing journal branch gives journal missing', async () => {
    mockGithub()
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const gamma = result.current.data?.find((c) => c.repo === 'wlasciciel/gamma')
    expect(gamma?.journal).toBe('missing')
    expect(gamma).not.toHaveProperty('gate')
  })

  it('other HTTP error on the journal puts the query in error state', async () => {
    mockGithub(projectResponses, (path) =>
      path === '/repos/wlasciciel/alpha/contents/journal.json'
        ? { kind: 'http', message: 'Błąd GitHuba', status: 500 }
        : undefined,
    )
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('network error puts the query in error state', async () => {
    mockGithub(projectResponses, (path) =>
      path === '/user/repos' ? { kind: 'network', message: 'Nie udało się połączyć z GitHubem' } : undefined,
    )
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as unknown as { kind: string }).kind).toBe('network')
  })

  it('network error for one project gives an error and not a partial list', async () => {
    mockGithub(projectResponses, (path) =>
      path === '/repos/wlasciciel/beta/issues'
        ? { kind: 'network', message: 'Nie udało się połączyć z GitHubem' }
        : undefined,
    )
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
  })
})
