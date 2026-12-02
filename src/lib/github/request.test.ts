import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, describe, expect, it } from 'vitest'
import { githubRequest } from './request'

describe('githubRequest', () => {
  afterEach(() => {
    clearMocks()
  })

  it('sends method and path through github_request and returns body', async () => {
    const calls: { command: string; args: unknown }[] = []
    mockIPC((command, args) => {
      calls.push({ command, args })
      return { status: 200, body: { login: 'wlasciciel' } }
    })

    const body = await githubRequest<{ login: string }>({ method: 'GET', path: '/user' })

    expect(body).toEqual({ login: 'wlasciciel' })
    expect(calls).toEqual([{ command: 'github_request', args: { request: { method: 'GET', path: '/user' } } }])
  })

  it('rejects with the GithubError from the command', async () => {
    const error = { kind: 'blocked', message: 'Ta operacja jest zablokowana w aplikacji', status: null }
    mockIPC(() => Promise.reject(error))

    await expect(githubRequest({ method: 'GET', path: '/user/emails' })).rejects.toEqual(error)
  })
})
