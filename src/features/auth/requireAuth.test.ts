import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, describe, expect, it } from 'vitest'
import { requireAuth } from './requireAuth'

async function redirectTarget(): Promise<string | null> {
  try {
    await requireAuth()
    return null
  } catch (thrown) {
    if (thrown instanceof Response) return thrown.headers.get('Location')
    throw thrown
  }
}

describe('requireAuth', () => {
  afterEach(() => {
    clearMocks()
  })

  it('redirects to /login unless auth_status is signed_in', async () => {
    for (const kind of ['signed_out', 'session_expired', 'expired', 'failed']) {
      mockIPC(() => ({ kind, message: kind }))
      expect(await redirectTarget()).toBe('/login')
    }
    mockIPC(() => {
      throw new Error('no backend')
    })
    expect(await redirectTarget()).toBe('/login')
  })

  it('redirects to /login when no test responses are installed (build without VITE_MOCK_IPC)', async () => {
    clearMocks()
    expect(await redirectTarget()).toBe('/login')
  })

  it('lets a signed in owner through', async () => {
    mockIPC(() => ({ kind: 'signed_in', message: 'Zalogowany' }))
    expect(await redirectTarget()).toBeNull()
  })
})
