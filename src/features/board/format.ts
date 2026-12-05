import type { ProjectBoard } from '@/lib/factory/boardModel'

const plurals = new Intl.PluralRules('pl')

const costFormat = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "$1,94": the dollar prefix is the mockup's. */
export function costText(usd: number): string {
  return `$${costFormat.format(usd)}`
}

/** The fixed 3 is the factory default of max_review_rounds; the app does not read factory.yml. */
export function roundText(round: number): string {
  return `runda ${round} z 3`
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
