import { useQuery } from '@tanstack/react-query'
import { fetchTask } from './fetchTask'
import { PROJECTS_REFETCH_MS } from './useFactoryProjects'

/** Details of task `number` of the project `repo` (`owner/repo`); data is `null` when there is no such task. */
export function useTask(repo: string, number: number) {
  return useQuery({
    queryKey: ['task', repo, number],
    queryFn: () => fetchTask(repo, number),
    refetchInterval: PROJECTS_REFETCH_MS,
    // The request goes through the Rust command, not the browser, so navigator.onLine must not pause it.
    networkMode: 'always',
  })
}
