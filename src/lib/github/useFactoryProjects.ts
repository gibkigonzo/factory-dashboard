import { useQuery } from '@tanstack/react-query'
import { sortProjects } from '../factory/card'
import type { ProjectCard } from '../factory/projectCard'
import { fetchFactoryProjects } from './fetchFactoryProjects'

/** How often the list refreshes in the background; ETag cache makes unchanged answers free. */
export const PROJECTS_REFETCH_MS = 60_000

function sortCards(cards: ProjectCard[]): ProjectCard[] {
  return sortProjects(
    cards.map((card) => ({ card, yourDecision: card.counters.yourDecision, lastActivity: card.lastActivity })),
  ).map((entry) => entry.card)
}

/** Cards of the factory projects of the signed-in account. */
export function useFactoryProjects() {
  return useQuery({
    queryKey: ['factory-projects'],
    queryFn: async () => sortCards(await fetchFactoryProjects()),
    refetchInterval: PROJECTS_REFETCH_MS,
    // The request goes through the Rust command, not the browser, so navigator.onLine must not pause it.
    networkMode: 'always',
  })
}
