import type { ProjectBoard } from '@/lib/factory/boardModel'

const plurals = new Intl.PluralRules('pl')

/** "1 zadanie", "3 zadania", "5 zadań", "0 zadań". */
export function tasksCount(count: number): string {
  const category = plurals.select(count)
  const word = category === 'one' ? 'zadanie' : category === 'few' ? 'zadania' : 'zadań'
  return `${count} ${word}`
}

/** Number of tasks in all columns except "Zrobione". */
export function openTasksCount(board: ProjectBoard): number {
  return board.columns.filter((c) => c.id !== 'done').reduce((sum, c) => sum + c.tasks.length, 0)
}

/** "1 otwarte zadanie", "3 otwarte zadania", "5 otwartych zadań". */
export function openTasksText(count: number): string {
  const category = plurals.select(count)
  if (category === 'one') return `${count} otwarte zadanie`
  return `${count} ${category === 'few' ? 'otwarte zadania' : 'otwartych zadań'}`
}
