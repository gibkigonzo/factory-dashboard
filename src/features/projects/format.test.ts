import { describe, expect, it } from 'vitest'
import { projectsCount, relativeTime } from './format'

const NOW = new Date('2026-12-04T12:00:00Z').getTime()
const ago = (ms: number) => new Date(NOW - ms).toISOString()

describe('relativeTime', () => {
  it('says "przed chwilą" under a minute', () => {
    expect(relativeTime(ago(20_000), NOW)).toBe('przed chwilą')
  })

  it('formats minutes, hours and days', () => {
    expect(relativeTime(ago(12 * 60_000), NOW)).toBe('12 min temu')
    expect(relativeTime(ago(65 * 60_000), NOW)).toBe('1 godz. temu')
    expect(relativeTime(ago(2 * 24 * 3_600_000), NOW)).toBe('2 dni temu')
    expect(relativeTime(ago(25 * 3_600_000), NOW)).toBe('1 dzień temu')
  })
})

describe('projectsCount', () => {
  it('inflects the noun', () => {
    expect(projectsCount(1)).toBe('1 projekt')
    expect(projectsCount(3)).toBe('3 projekty')
    expect(projectsCount(5)).toBe('5 projektów')
    expect(projectsCount(0)).toBe('0 projektów')
  })
})
