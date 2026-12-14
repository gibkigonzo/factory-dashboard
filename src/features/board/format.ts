import type { ProjectBoard } from '@/lib/factory/boardModel'
import { MAX_REVIEW_ROUNDS } from '@/lib/factory/review'
import { plural } from '@/lib/plural'

export function roundText(round: number): string {
  return `runda ${round} z ${MAX_REVIEW_ROUNDS}`
}

/** Number of tasks in all columns except "Zrobione". */
export function openTasksCount(board: ProjectBoard): number {
  return board.columns.filter((c) => c.id !== 'done').reduce((sum, c) => sum + c.tasks.length, 0)
}

/** "1 otwarte zadanie", "3 otwarte zadania", "5 otwartych zadań". */
export function openTasksText(count: number): string {
  return plural(count, 'otwarte zadanie', 'otwarte zadania', 'otwartych zadań')
}
