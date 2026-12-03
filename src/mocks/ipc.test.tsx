import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks } from '@tauri-apps/api/mocks'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useFactoryProjects } from '../lib/github/useFactoryProjects'
import { installIpcMock } from './ipc'

function render() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useFactoryProjects(), { wrapper })
}

describe('IPC mock project list', () => {
  beforeEach(() => {
    localStorage.clear()
    installIpcMock()
  })

  afterEach(() => {
    clearMocks()
    localStorage.clear()
  })

  it('default mock serves at least three projects in different line states', async () => {
    const { result } = render()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const cards = result.current.data ?? []
    expect(cards.length).toBeGreaterThanOrEqual(3)
    expect(new Set(cards.map((c) => c.line.kind))).toEqual(new Set(['running', 'stopped', 'limit']))
    expect(cards.some((c) => c.journal === 'missing')).toBe(true)
  })

  it('scenario empty gives an empty list', async () => {
    localStorage.setItem('mock:projects', 'empty')
    const { result } = render()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('scenario loading keeps the query pending', async () => {
    localStorage.setItem('mock:projects', 'loading')
    const { result } = render()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(result.current.isPending).toBe(true)
  })

  it('scenario network-error gives an error with kind network', async () => {
    localStorage.setItem('mock:projects', 'network-error')
    const { result } = render()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as unknown as { kind: string }).kind).toBe('network')
  })
})
