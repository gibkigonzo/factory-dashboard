import { describe, expect, it } from 'vitest'
import { plural } from './plural'

const files = (n: number) => plural(n, 'plik', 'pliki', 'plików')

describe('plural', () => {
  it('uses the one form for 1', () => {
    expect(files(1)).toBe('1 plik')
  })

  it('uses the few form for 2-4 and 22-24', () => {
    expect(files(3)).toBe('3 pliki')
    expect(files(22)).toBe('22 pliki')
  })

  it('uses the many form for 0, 5-21 and 25', () => {
    expect(files(0)).toBe('0 plików')
    expect(files(5)).toBe('5 plików')
    expect(files(12)).toBe('12 plików')
    expect(files(25)).toBe('25 plików')
  })
})

describe('plural rules', () => {
  it('only plural.ts creates Intl.PluralRules', () => {
    const sources = import.meta.glob('/src/**/*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>
    const needle = 'new Intl.' + 'PluralRules'
    const offenders = Object.entries(sources)
      .filter(([path]) => !/\.test\.tsx?$/.test(path) && path !== '/src/lib/plural.ts')
      .filter(([, source]) => source.includes(needle))
      .map(([path]) => path)
    expect(offenders).toEqual([])
  })
})
