import { describe, expect, it } from 'vitest'
import type { ProjectBoard } from '@/lib/factory/boardModel'
import { openTasksCount, openTasksText, tasksCount } from './format'

const task = (number: number) => ({ number, title: `T${number}`, url: `https://github.com/o/r/issues/${number}` })

describe('tasksCount', () => {
  it('inflects zadanie, zadania, zadań', () => {
    expect(tasksCount(1)).toBe('1 zadanie')
    expect(tasksCount(3)).toBe('3 zadania')
    expect(tasksCount(5)).toBe('5 zadań')
    expect(tasksCount(0)).toBe('0 zadań')
  })
})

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
