import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('./*Card.tsx', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

const SECTION_CARDS = ['SpecCard', 'RiskCard', 'PlanCard', 'BlockedCard', 'TaskFactsCard', 'ReviewNotesCard']

function sourceOf(name: string): string {
  return sources[`./${name}.tsx`] ?? ''
}

describe('task section cards', () => {
  it('each task section card uses SectionCard', () => {
    for (const name of SECTION_CARDS) {
      expect(sourceOf(name), name).toContain("from '@/components/SectionCard'")
    }
  })

  it('build no own header or content container', () => {
    for (const name of SECTION_CARDS) {
      const source = sourceOf(name)
      expect(source, name).not.toBe('')
      expect(source, name).not.toMatch(/CardHeader|CardTitle|CardDescription/)
      expect(source, name).not.toContain('px-(--card-spacing)')
    }
  })
})
