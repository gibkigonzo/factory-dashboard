import { useQuery } from '@tanstack/react-query'
import { fetchProjectBoard } from './fetchProjectBoard'
import { PROJECTS_REFETCH_MS } from './useFactoryProjects'

/** Board model of the project `owner/repo`. */
export function useProjectBoard(repo: string) {
  return useQuery({
    queryKey: ['project-board', repo],
    queryFn: () => fetchProjectBoard(repo),
    refetchInterval: PROJECTS_REFETCH_MS,
    // The request goes through the Rust command, not the browser, so navigator.onLine must not pause it.
    networkMode: 'always',
  })
}
