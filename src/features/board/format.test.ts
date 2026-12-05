import { describe, expect, it } from 'vitest'
import type { ProjectBoard } from '@/lib/factory/boardModel'
import { costText, openTasksCount, openTasksText, roundText } from './format'

describe('costText and roundText', () => {
  it('format as in the mockup', () => {
    expect(costText(1.94)).toBe('$1,94')
    expect(costText(0.5)).toBe('$0,50')
    expect(roundText(3)).toBe('runda 3 z 3')
  })
})

const task = (number: number) => ({ number, title: `T${number}`, url: `https://github.com/o/r/issues/${number}` })

describe('openTasksText', () => {
  it('inflects otwarte zadanie, zadania, zadań', () => {
    expect(openTasksText(1)).toBe('1 otwarte zadanie')
    expect(openTasksText(2)).toBe('2 otwarte zadania')
    expect(openTasksText(10)).toBe('10 otwartych zadań')
  })
})

describe('openTasksCount', () => {
  it('counts every column except done', () => {
    const board = {
      repo: 'o/r',
      columns: [
        { id: 'new', title: 'Nowe', tasks: [task(1), task(2)] },
        { id: 'blocked', title: 'Zablokowane', tasks: [task(3)] },
        { id: 'done', title: 'Zrobione', tasks: [task(4), task(5)] },
      ],
      done: { tasks: [], total: 2, closedUrl: '' },
      line: { kind: 'running' },
    } as ProjectBoard
    expect(openTasksCount(board)).toBe(3)
  })
})
