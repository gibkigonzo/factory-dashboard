import { describe, expect, it } from 'vitest'
import testingDocs from '../../docs/testing.md?raw'
import { projectResponses, mergeFixtures } from './fixtures'

describe('fixtures', () => {
  it('loads fixtures from e2e/fixtures/github and keeps no legacy projects.json', () => {
    expect(Object.keys(import.meta.glob('../../e2e/fixtures/github/**/*.json')).length).toBeGreaterThan(0)
    expect(Object.keys(import.meta.glob('../../e2e/fixtures/*.json'))).toEqual([])
    expect(projectResponses['/user/repos']).toBeInstanceOf(Array)
    expect(projectResponses['/user']).toEqual({ login: 'wlasciciel' })
  })

  it('splits task paths from repo paths', () => {
    const task = (n: number) => `/repos/wlasciciel/aplikacja-budzet/issues/${n}`
    expect(projectResponses[task(33)]).toBeDefined()
    expect(projectResponses[`${task(33)}/comments`]).toBeDefined()
    expect(projectResponses[`${task(233)}/comments`]).toBeDefined()
    expect(projectResponses['/repos/wlasciciel/aplikacja-budzet/issues']).toBeDefined()
  })

  it('has every path of the former projects.json plus /user', () => {
    const repo = (name: string) => `/repos/wlasciciel/${name}`
    const workflows = (name: string, file: string) => [
      `${repo(name)}/contents/.github/workflows`,
      `${repo(name)}/contents/.github/workflows/${file}`,
    ]
    const budget = repo('aplikacja-budzet')
    const expected = [
      '/user',
      '/user/repos',
      ...workflows('alpha', 'factory.yml'),
      `${repo('alpha')}/contents/journal.json`,
      `${repo('alpha')}/issues`,
      `${repo('alpha')}/issues/22/comments`,
      `${repo('alpha')}/issues/23/comments`,
      `${repo('alpha')}/pulls`,
      `${budget}/contents/journal.json`,
      `${budget}/issues`,
      `${budget}/pulls`,
      ...[33, 39, 40, 41].flatMap((n) => [`${budget}/issues/${n}`, `${budget}/issues/${n}/comments`]),
      ...[233, 236, 238].map((n) => `${budget}/issues/${n}/comments`),
      ...workflows('beta', 'factory.yml'),
      `${repo('beta')}/contents/journal.json`,
      `${repo('beta')}/issues`,
      `${repo('beta')}/pulls`,
      ...workflows('delta', 'ci.yml'),
      ...workflows('gamma', 'factory.yml'),
      `${repo('gamma')}/issues`,
      `${repo('gamma')}/pulls`,
      ...workflows('zeta', 'factory.yml'),
    ]
    expect(Object.keys(projectResponses).sort()).toEqual([...expected].sort())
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

  it('docs/testing.md has the fixture rules word for word', () => {
    const rules = [
      '- Odpowiedzi GitHuba dla nowego stanu ekranu dopisujesz w nowym pliku w `e2e/fixtures/github/`: jeden plik na repo i jeden na zadanie. Istniejących plików innych ekranów nie rozbudowujesz, żeby zadania o różnych ekranach nie czekały na siebie w kolejce.',
      '- Nowy projekt w fiksturach dostaje tylko endpointy swojego repo. Na listę projektów dopisujesz go tylko wtedy, gdy zadanie zmienia ekran projektów, żeby inne zrzuty się nie zmieniały.',
      '- Fikstury ekranu odtwarzają dane makiety na tyle, żeby na zrzucie był widoczny każdy element makiety objęty zadaniem (plakietki, stopki, koszty). Treść, której zadanie nie dotyczy, może być zastępcza.',
    ]
    const section = testingDocs.slice(testingDocs.indexOf('Zrzuty ekranu'))
    for (const rule of rules) expect(section).toContain(rule)
  })
})
