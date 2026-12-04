import { invoke } from '@tauri-apps/api/core'

export interface GithubRequestParams {
  method: 'GET' | 'POST'
  path: string
  query?: [string, string][]
  body?: unknown
}

/** Błąd komendy `github_request`: stały komunikat, bez szczegółów transportu. */
export interface GithubError {
  kind: string
  message: string
  status?: number | null
}

/** Type guard: błąd z komendy `github_request` ma `kind` i `message`. */
export function isGithubError(error: unknown): error is GithubError {
  return typeof error === 'object' && error !== null && 'kind' in error && 'message' in error
}

interface GithubResponse<T> {
  status: number
  body: T
}

/** Jedyna droga do API GitHuba z TypeScriptu: komenda Rusta z listą dozwolonych endpointów. */
export async function githubRequest<T>(params: GithubRequestParams): Promise<T> {
  const response = await invoke<GithubResponse<T>>('github_request', { request: params })
  return response.body
}
