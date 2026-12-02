import { useQuery } from '@tanstack/react-query'
import { githubRequest } from './request'

export interface Viewer {
  login: string
}

/** Zalogowane konto GitHuba. */
export function useViewer() {
  return useQuery({
    queryKey: ['viewer'],
    queryFn: () => githubRequest<Viewer>({ method: 'GET', path: '/user' }),
  })
}
