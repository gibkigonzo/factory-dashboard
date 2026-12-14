import { describe, expect, it } from 'vitest'
import { githubResponses, mergeFixtures } from './fixtures'

describe('fixtures', () => {
  it('loads fixtures from e2e/fixtures/github and keeps no legacy projects.json', () => {
    expect(Object.keys(import.meta.glob('../../e2e/fixtures/github/**/*.json')).length).toBeGreaterThan(0)
    expect(Object.keys(import.meta.glob('../../e2e/fixtures/*.json'))).toEqual([])
    expect(githubResponses['/user/repos']).toBeInstanceOf(Array)
    expect(githubResponses['/user']).toEqual({ login: 'wlasciciel' })
  })

  it('splits task paths from repo paths', () => {
    const task = (n: number) => `/repos/wlasciciel/aplikacja-budzet/issues/${n}`
    expect(githubResponses[task(33)]).toBeDefined()
    expect(githubResponses[`${task(33)}/comments`]).toBeDefined()
    expect(githubResponses[`${task(233)}/comments`]).toBeDefined()
    expect(githubResponses['/repos/wlasciciel/aplikacja-budzet/issues']).toBeDefined()
  })

  it('rejects a path defined in two files', () => {
    expect(() => mergeFixtures({ 'a.json': { '/x': 1 }, 'b.json': { '/x': 2 } })).toThrow(/\/x.*a\.json.*b\.json/)
  })

  it('keeps the $file entry format', () => {
    const merged = mergeFixtures({ 'a.json': { '/f': { $file: 'zażółć' }, '/g': [1] } })
    expect(merged['/g']).toEqual([1])
    const file = merged['/f'] as { type: string; encoding: string; content: string }
    expect(file.type).toBe('file')
    expect(file.encoding).toBe('base64')
    expect(new TextDecoder().decode(Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0)))).toBe('zażółć')
  })
})
