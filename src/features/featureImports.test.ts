import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('./*/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

const IMPORT_SPECIFIER = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g

/** Features (other than the file's own) that `source` imports from; `dir` is the file's directory under src/features. */
function foreignFeatureImports(dir: string[], source: string): string[] {
  const own = dir[0]
  const found: string[] = []
  for (const match of source.matchAll(IMPORT_SPECIFIER)) {
    const specifier = match[1] ?? ''
    let target: string[] | undefined
    if (specifier.startsWith('@/features/')) {
      target = specifier.slice('@/features/'.length).split('/')
    } else if (specifier.startsWith('.')) {
      const resolved = ['features', ...dir]
      for (const part of specifier.split('/')) {
        if (part === '..') resolved.pop()
        else if (part !== '.') resolved.push(part)
      }
      if (resolved[0] === 'features') target = resolved.slice(1)
    }
    const feature = target?.[0]
    if (feature && target && target.length > 1 && feature !== own) found.push(feature)
  }
  return found
}

describe('feature imports', () => {
  it('no feature imports from another feature', () => {
    const violations = Object.entries(sources).flatMap(([path, source]) => {
      const dir = path.slice('./'.length).split('/').slice(0, -1)
      return foreignFeatureImports(dir, source).map((name) => `${path} -> ${name}`)
    })
    expect(Object.keys(sources).length).toBeGreaterThan(0)
    expect(violations).toEqual([])
  })

  it('detects an alias import', () => {
    expect(foreignFeatureImports(['task'], "import { x } from '@/features/board/format'")).toEqual(['board'])
  })

  it('detects a relative import', () => {
    expect(foreignFeatureImports(['board'], "import { x } from '../projects/format'")).toEqual(['projects'])
  })

  it('allows own-feature, lib and non-feature imports', () => {
    const source =
      "import { a } from './format'\nimport { b } from '@/lib/factory/costs'\nimport { c } from '../../mocks/ipc'"
    expect(foreignFeatureImports(['board'], source)).toEqual([])
  })
})
