import { invoke } from '@tauri-apps/api/core'
import { clearMocks } from '@tauri-apps/api/mocks'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createQueryWrapper } from '../__tests__/queryClient'
import { useFactoryProjects } from '../lib/github/useFactoryProjects'
import { installIpcMock } from './ipc'

function renderFactoryProjects() {
  return renderHook(() => useFactoryProjects(), { wrapper: createQueryWrapper() })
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
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const cards = result.current.data ?? []
    expect(cards.length).toBeGreaterThanOrEqual(3)
    expect(new Set(cards.map((c) => c.line.kind))).toEqual(new Set(['running', 'stopped', 'limit']))
    expect(cards.some((c) => c.journal === 'missing')).toBe(true)
  })

  it('issues list answers only the requested state', async () => {
    const request = (state: string) =>
      invoke<{ body: { number: number }[] }>('github_request', {
        request: { method: 'GET', path: '/repos/wlasciciel/alpha/issues', query: [['state', state]] },
      })
    expect((await request('closed')).body.map((i) => i.number)).toEqual([8])
    expect((await request('open')).body.map((i) => i.number)).not.toContain(8)
  })

  it('scenario empty gives an empty list', async () => {
    localStorage.setItem('mock:projects', 'empty')
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('scenario loading keeps the query pending', async () => {
    localStorage.setItem('mock:projects', 'loading')
    const { result } = renderFactoryProjects()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(result.current.isPending).toBe(true)
  })

  it('scenario network-error gives an error with kind network', async () => {
    localStorage.setItem('mock:projects', 'network-error')
    const { result } = renderFactoryProjects()
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as unknown as { kind: string }).kind).toBe('network')
  })
})
