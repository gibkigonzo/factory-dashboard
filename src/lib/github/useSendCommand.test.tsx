import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { useSendCommand } from './useSendCommand'

interface Request {
  method: string
  path: string
  body?: unknown
}

function mockPost(fail = false): Request[] {
  const requests: Request[] = []
  mockIPC((_command, args) => {
    const { request } = args as { request: Request }
    requests.push(request)
    if (fail) return Promise.reject({ kind: 'network', message: 'Brak sieci' })
    return { status: 201, body: { id: 1 } }
  })
  return requests
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

function setup(dataUpdatedAt = 1) {
  return renderHook(({ at }) => useSendCommand('wlasciciel/app', 21, at), {
    wrapper,
    initialProps: { at: dataUpdatedAt },
  })
}

describe('useSendCommand', () => {
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('posts /change to the PR', async () => {
    const requests = mockPost()
    const { result } = setup()
    await act(() => result.current.send('/change', '  popraw nagłówek '))
    expect(requests).toEqual([
      {
        method: 'POST',
        path: '/repos/wlasciciel/app/issues/21/comments',
        body: { body: '/change popraw nagłówek' },
      },
    ])
  })

  it('posts /plan with the answer to the issue', async () => {
    const requests = mockPost()
    const { result } = setup()
    await act(() => result.current.send('/plan', 'A'))
    expect(requests).toEqual([
      { method: 'POST', path: '/repos/wlasciciel/app/issues/21/comments', body: { body: '/plan A' } },
    ])
  })

  it('posts /reject without text', async () => {
    const requests = mockPost()
    const { result } = setup()
    await act(() => result.current.send('/reject'))
    expect(requests[0]?.body).toEqual({ body: '/reject' })
  })

  it('posts /approve to the issue', async () => {
    const requests = mockPost()
    const { result } = setup()
    await act(() => result.current.send('/approve'))
    expect(requests).toEqual([
      { method: 'POST', path: '/repos/wlasciciel/app/issues/21/comments', body: { body: '/approve' } },
    ])
  })

  it('resume posts the ready label and no comment', async () => {
    const requests = mockPost()
    const { result } = setup()
    await act(() => result.current.resume())
    expect(requests).toEqual([
      { method: 'POST', path: '/repos/wlasciciel/app/issues/21/labels', body: { labels: ['ready'] } },
    ])
    await waitFor(() => expect(result.current.sent).toBe(true))
  })

  it('resume error is reported without sent', async () => {
    mockPost(true)
    const { result } = setup()
    let ok = true
    await act(async () => {
      ok = await result.current.resume()
    })
    expect(ok).toBe(false)
    await waitFor(() => expect(result.current.error).toBe(true))
    expect(result.current.sent).toBe(false)
  })

  it('sent until next refresh', async () => {
    mockPost()
    const { result, rerender } = setup(1)
    expect(result.current.sent).toBe(false)
    let ok = false
    await act(async () => {
      ok = await result.current.send('/reject')
    })
    expect(ok).toBe(true)
    await waitFor(() => expect(result.current.sent).toBe(true))
    rerender({ at: 2 })
    expect(result.current.sent).toBe(false)
  })

  it('error is reported without sent', async () => {
    mockPost(true)
    const { result } = setup()
    let ok = true
    await act(async () => {
      ok = await result.current.send('/reject')
    })
    expect(ok).toBe(false)
    await waitFor(() => expect(result.current.error).toBe(true))
    expect(result.current.sent).toBe(false)
  })
})
