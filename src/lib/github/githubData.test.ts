import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, describe, expect, it } from 'vitest'
import { JOURNAL_BRANCH, JOURNAL_PATH } from '../factory/journal'
import { fetchJournal, fetchOpenPulls } from './githubData'

interface Call {
  path: string
  query: [string, string][]
}

let calls: Call[] = []

function mockGithub(respond: () => unknown): void {
  calls = []
  mockIPC((_command, args) => {
    const request = (args as { request: { path: string; query?: [string, string][] } }).request
    calls.push({ path: request.path, query: request.query ?? [] })
    return respond()
  })
}

const notFound = () => Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })

describe('fetchJournal', () => {
  afterEach(() => {
    clearMocks()
  })

  it('requests JOURNAL_PATH from JOURNAL_BRANCH ref', async () => {
    mockGithub(notFound)
    await fetchJournal('o/r')
    expect(calls).toEqual([{ path: `/repos/o/r/contents/${JOURNAL_PATH}`, query: [['ref', JOURNAL_BRANCH]] }])
  })

  it('returns missing on 404 and rejects on other HTTP errors', async () => {
    mockGithub(notFound)
    await expect(fetchJournal('o/r')).resolves.toEqual({ status: 'missing' })
    const error = { kind: 'http', message: 'Błąd', status: 500 }
    mockGithub(() => Promise.reject(error))
    await expect(fetchJournal('o/r')).rejects.toEqual(error)
  })

  it('does not report a present file as missing', async () => {
    const journal = { updated: '2026-12-01T00:00:00Z', line: { state: 'running' }, tasks: [], line_problems: [] }
    mockGithub(() => ({ status: 200, body: { content: btoa(JSON.stringify(journal)), encoding: 'base64' } }))
    const result = await fetchJournal('o/r')
    expect(result.status).not.toBe('missing')
  })
})

describe('fetchOpenPulls', () => {
  afterEach(() => {
    clearMocks()
  })

  it('requests open pulls with per_page 100', async () => {
    const pulls = [{ number: 1, body: null, updated_at: 'x', head: { ref: 'factory/1-a' }, user: { login: 'b' } }]
    mockGithub(() => ({ status: 200, body: pulls }))
    await expect(fetchOpenPulls('o/r')).resolves.toEqual(pulls)
    expect(calls).toEqual([
      {
        path: '/repos/o/r/pulls',
        query: [
          ['state', 'open'],
          ['per_page', '100'],
        ],
      },
    ])
  })
})
