import type { PrComment } from '../factory/blocks'
import { JOURNAL_BRANCH, JOURNAL_PATH, parseJournal, type Journal } from '../factory/journal'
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
  created_at?: string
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
 * Issues and PRs of a repo in the given state (the endpoint returns PRs too).
 * Open ones are capped at MAX_ISSUE_PAGES pages. Closed ones are read to the last page,
 * because their count is shown as the total of closed tasks.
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
  const maxPages = state === 'closed' ? Infinity : MAX_ISSUE_PAGES
  for (let page = 1; page <= maxPages; page++) {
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

export interface PullItem {
  number: number
  body: string | null
  updated_at: string
  head: { ref: string }
  user: { login: string }
}

/** Open pull requests of a repo (first page). */
export function fetchOpenPulls(repo: string): Promise<PullItem[]> {
  return githubRequest<PullItem[]>({
    method: 'GET',
    path: `/repos/${repo}/pulls`,
    query: [['state', 'open'], PER_PAGE],
  })
}

/** The factory journal of a repo, read from its journal branch; a missing file gives `missing`. */
export async function fetchJournal(repo: string): Promise<Journal> {
  const file = await getOrNull<ContentsFile>(`/repos/${repo}/contents/${JOURNAL_PATH}`, [['ref', JOURNAL_BRANCH]])
  return parseJournal(repo, file ? decode(file) : null).value
}

/** Drops pull requests from the issues endpoint's items. */
export function withoutPulls(items: IssueItem[]): IssueItem[] {
  return items.filter((i) => i.pull_request === undefined)
}
