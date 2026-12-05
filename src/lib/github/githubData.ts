import { currentVerdict, type PrComment } from '../factory/verdicts'
import { githubRequest, type GithubError } from './request'

export interface ContentsFile {
  content: string
  encoding: string
}

export interface IssueItem {
  number: number
  state: 'open' | 'closed'
  title: string
  body: string | null
  updated_at: string
  closed_at?: string | null
  labels: { name: string }[]
  pull_request?: unknown
}

export const PER_PAGE: [string, string] = ['per_page', '100']

const MAX_ISSUE_PAGES = 10

function isNotFound(error: unknown): boolean {
  const { kind, status } = (error ?? {}) as Partial<GithubError>
  return kind === 'http' && status === 404
}

/** GET that treats 404 as "does not exist" and passes every other error on. */
export async function getOrNull<T>(path: string, query?: [string, string][]): Promise<T | null> {
  try {
    return await githubRequest<T>({ method: 'GET', path, ...(query ? { query } : {}) })
  } catch (error) {
    if (isNotFound(error)) return null
    throw error
  }
}

export function decode(file: ContentsFile): string {
  const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, '')), (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/**
 * Issues and PRs of a repo in the given state, up to MAX_ISSUE_PAGES pages (the endpoint returns PRs too).
 * Closed ones come newest-updated first, so the most recently closed are within the fetched pages
 * even in a repo with more closed issues than the cap.
 */
export async function fetchIssues(repo: string, state: 'open' | 'closed'): Promise<IssueItem[]> {
  const all: IssueItem[] = []
  const order: [string, string][] =
    state === 'closed'
      ? [
          ['sort', 'updated'],
          ['direction', 'desc'],
        ]
      : []
  for (let page = 1; page <= MAX_ISSUE_PAGES; page++) {
    const items = await githubRequest<IssueItem[]>({
      method: 'GET',
      path: `/repos/${repo}/issues`,
      query: [['state', state], ...order, PER_PAGE, ['page', String(page)]],
    })
    all.push(...items)
    if (items.length < Number(PER_PAGE[1])) break
  }
  return all
}

export function fetchPrComments(repo: string, number: number): Promise<PrComment[]> {
  return githubRequest<PrComment[]>({
    method: 'GET',
    path: `/repos/${repo}/issues/${number}/comments`,
    query: [PER_PAGE],
  })
}

/** Action of the current shadow verdict of a PR, `null` when there is none yet. */
export function currentVerdictAction(repo: string, number: number, comments: PrComment[]): string | null {
  return currentVerdict(repo, number, comments)?.action ?? null
}

/** Drops pull requests from the issues endpoint's items. */
export function withoutPulls(items: IssueItem[]): IssueItem[] {
  return items.filter((i) => i.pull_request === undefined)
}
