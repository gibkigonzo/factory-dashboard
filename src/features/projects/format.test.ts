import { describe, expect, it } from 'vitest'
import { projectsCount } from './format'

describe('projectsCount', () => {
  it('inflects the noun', () => {
    expect(projectsCount(1)).toBe('1 projekt')
    expect(projectsCount(3)).toBe('3 projekty')
    expect(projectsCount(5)).toBe('5 projektów')
    expect(projectsCount(0)).toBe('0 projektów')
  })
})
