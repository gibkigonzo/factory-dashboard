import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { gateOne } from '../factory/card'
import { parseJournal } from '../factory/journal'
import { projectResponses } from '../../mocks/fixtures'
import { useFactoryProjects } from './useFactoryProjects'

type Answers = Record<string, unknown>
type Reject = (path: string) => unknown

function mockGithub(answers: Answers = projectResponses, reject?: Reject): void {
  mockIPC((command, args) => {
    if (command !== 'github_request') throw new Error(`Unexpected command ${command}`)
    const path = (args as { request: { path: string } }).request.path
    const error = reject?.(path)
    if (error !== undefined) return Promise.reject(error)
    if (path in answers) return { status: 200, body: answers[path] }
    return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
  })
}

function render() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useFactoryProjects(), { wrapper })
}

describe('useFactoryProjects', () => {
  afterEach(() => {
    clearMocks()
  })

  it('returns only repos with the factory pipeline workflow', async () => {
    mockGithub()
    const { result } = render()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const repos = result.current.data?.map((card) => card.repo).sort()
    // delta has another workflow and epsilon has no workflows directory (404).
    expect(repos).toEqual(['wlasciciel/alpha', 'wlasciciel/beta', 'wlasciciel/gamma'])
  })

  it('returns an empty list when the account has no repos', async () => {
    mockGithub({ '/user/repos': [] })
    const { result } = render()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('returns a card per project', async () => {
    mockGithub()
    const { result } = render()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const cards = result.current.data ?? []
    // alpha waits for the owner's decision, so it is first.
    expect(cards.map((c) => c.repo)).toEqual(['wlasciciel/alpha', 'wlasciciel/beta', 'wlasciciel/gamma'])
    const [alpha, beta, gamma] = cards
    expect(alpha?.line).toEqual({ kind: 'running' })
    expect(alpha?.counters).toEqual({ inProgress: 1, yourDecision: 1, blocked: 1 })
    expect(alpha?.lastActivity).toBe('2026-12-02T08:00:00.000Z')
    const journal = parseJournal('x', (await decodedJournal()) ?? null).value
    expect(alpha?.gate).toEqual(gateOne(journal))
    expect(beta?.line).toEqual({ kind: 'stopped', reason: 'Stop: przegląd kosztów' })
    expect(gamma?.line.kind).toBe('limit')
  })

  it('missing journal branch gives journal missing', async () => {
    mockGithub()
    const { result } = render()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const gamma = result.current.data?.find((c) => c.repo === 'wlasciciel/gamma')
    expect(gamma?.journal).toBe('missing')
    expect(gamma?.gate.rated).toBe(0)
    expect(gamma?.gate.of).toBe(20)
  })

  it('other HTTP error on the journal puts the query in error state', async () => {
    mockGithub(projectResponses, (path) =>
      path === '/repos/wlasciciel/alpha/contents/journal.json'
        ? { kind: 'http', message: 'Błąd GitHuba', status: 500 }
        : undefined,
    )
    const { result } = render()
    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('network error puts the query in error state', async () => {
    mockGithub(projectResponses, (path) =>
      path === '/user/repos' ? { kind: 'network', message: 'Nie udało się połączyć z GitHubem' } : undefined,
    )
    const { result } = render()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as unknown as { kind: string }).kind).toBe('network')
  })

  it('network error for one project gives an error and not a partial list', async () => {
    mockGithub(projectResponses, (path) =>
      path === '/repos/wlasciciel/beta/issues'
        ? { kind: 'network', message: 'Nie udało się połączyć z GitHubem' }
        : undefined,
    )
    const { result } = render()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
  })
})

async function decodedJournal(): Promise<string | undefined> {
  const file = projectResponses['/repos/wlasciciel/alpha/contents/journal.json'] as { content: string }
  return new TextDecoder().decode(Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0)))
}
