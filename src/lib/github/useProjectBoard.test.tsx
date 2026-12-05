import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { useProjectBoard } from './useProjectBoard'

function render(repo: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useProjectBoard(repo), { wrapper })
}

const closedIssue = (number: number) => ({
  number,
  state: 'closed',
  title: `Task ${number}`,
  body: null,
  updated_at: '2026-12-01T00:00:00Z',
  closed_at: `2026-12-0${number}T00:00:00Z`,
  labels: [{ name: 'planned' }],
})

describe('useProjectBoard', () => {
  afterEach(() => {
    clearMocks()
  })

  it('returns board model for repo', async () => {
    mockIPC((_command, args) => {
      const request = (args as { request: { path: string; query?: [string, string][] } }).request
      const state = request.query?.find(([k]) => k === 'state')?.[1]
      if (request.path === '/repos/owner/repo/issues') {
        return { status: 200, body: state === 'closed' ? [closedIssue(1), closedIssue(2)] : [] }
      }
      if (request.path.includes('/contents/'))
        return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
      return { status: 200, body: [] }
    })
    const { result } = render('owner/repo')
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.repo).toBe('owner/repo')
    expect(result.current.data?.columns).toHaveLength(8)
    expect(result.current.data?.line).toEqual({ kind: 'running' })
    expect(result.current.data?.done.total).toBe(2)
  })

  it('passes the request error on', async () => {
    mockIPC(() => Promise.reject({ kind: 'network', message: 'Nie udało się połączyć z GitHubem' }))
    const { result } = render('owner/repo')
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as unknown as { kind: string }).kind).toBe('network')
  })
})
