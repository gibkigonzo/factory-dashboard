import { parseFactoryProjects, type RepoWorkflows } from '../factory/project'
import { parseJournal } from '../factory/journal'
import { projectCard, type CardIssue, type CardPr, type ProjectCard } from '../factory/projectCard'
import { parseVerdicts, type PrComment } from '../factory/verdicts'
import { githubRequest, type GithubError } from './request'

interface RepoItem {
  full_name: string
  pushed_at: string
  archived: boolean
}

interface ContentsFile {
  content: string
  encoding: string
}

interface ContentsEntry {
  path: string
  type: string
}

interface IssueItem {
  number: number
  state: 'open' | 'closed'
  title: string
  body: string | null
  updated_at: string
  labels: { name: string }[]
  pull_request?: unknown
}

interface PullItem {
  number: number
  updated_at: string
  head: { ref: string }
}

const PER_PAGE: [string, string] = ['per_page', '100']

function isNotFound(error: unknown): boolean {
  const { kind, status } = (error ?? {}) as Partial<GithubError>
  return kind === 'http' && status === 404
}

/** GET that treats 404 as "does not exist" and passes every other error on. */
async function getOrNull<T>(path: string, query?: [string, string][]): Promise<T | null> {
  try {
    return await githubRequest<T>({ method: 'GET', path, ...(query ? { query } : {}) })
  } catch (error) {
    if (isNotFound(error)) return null
    throw error
  }
}

function decode(file: ContentsFile): string {
  const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, '')), (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

async function fetchWorkflows(repo: string): Promise<RepoWorkflows> {
  const entries = await getOrNull<ContentsEntry[]>(`/repos/${repo}/contents/.github/workflows`)
  const files = (entries ?? []).filter((e) => e.type === 'file' && /\.ya?ml$/.test(e.path))
  const workflows = await Promise.all(
    files.map(async (entry) => {
      const file = await getOrNull<ContentsFile>(`/repos/${repo}/contents/${entry.path}`)
      return file ? { path: entry.path, content: decode(file) } : null
    }),
  )
  return { repo, workflows: workflows.filter((w) => w !== null) }
}

async function fetchPr(repo: string, pr: PullItem): Promise<CardPr> {
  const base = { number: pr.number, branch: pr.head.ref, updatedAt: pr.updated_at }
  if (!pr.head.ref.startsWith('factory/')) return { ...base, verdict: null }
  const comments = await githubRequest<PrComment[]>({
    method: 'GET',
    path: `/repos/${repo}/issues/${pr.number}/comments`,
    query: [PER_PAGE],
  })
  const verdicts = parseVerdicts({ repo, number: pr.number }, repo.split('/')[0] ?? '', comments)
  return { ...base, verdict: verdicts.value.current?.action ?? null }
}

const MAX_ISSUE_PAGES = 10

/** Open issues and PRs of a repo, all pages (the endpoint returns PRs too). */
async function fetchOpenIssues(repo: string): Promise<IssueItem[]> {
  const all: IssueItem[] = []
  for (let page = 1; page <= MAX_ISSUE_PAGES; page++) {
    const items = await githubRequest<IssueItem[]>({
      method: 'GET',
      path: `/repos/${repo}/issues`,
      query: [['state', 'open'], PER_PAGE, ['page', String(page)]],
    })
    all.push(...items)
    if (items.length < Number(PER_PAGE[1])) break
  }
  return all
}

async function fetchCard(repo: RepoItem, version: string | null): Promise<ProjectCard> {
  const name = repo.full_name
  const [issues, pulls, journalFile] = await Promise.all([
    fetchOpenIssues(name),
    githubRequest<PullItem[]>({ method: 'GET', path: `/repos/${name}/pulls`, query: [['state', 'open'], PER_PAGE] }),
    getOrNull<ContentsFile>(`/repos/${name}/contents/journal.json`, [['ref', 'factory-journal']]),
  ])
  const prs = await Promise.all(pulls.map((pr) => fetchPr(name, pr)))
  const cardIssues: CardIssue[] = issues
    .filter((i) => i.pull_request === undefined)
    .map((i) => ({
      number: i.number,
      state: i.state,
      labels: i.labels,
      title: i.title,
      body: i.body,
      updatedAt: i.updated_at,
    }))
  const journal = parseJournal(name, journalFile ? decode(journalFile) : null).value
  return projectCard({ repo: name, version, pushedAt: repo.pushed_at, issues: cardIssues, prs, journal })
}

/** Cards of all repos that use the factory pipeline workflow; any request error rejects the whole call. */
export async function fetchFactoryProjects(): Promise<ProjectCard[]> {
  const repos = (
    await githubRequest<RepoItem[]>({
      method: 'GET',
      path: '/user/repos',
      query: [PER_PAGE, ['sort', 'pushed']],
    })
  ).filter((r) => !r.archived)
  const workflows = await Promise.all(repos.map((r) => fetchWorkflows(r.full_name)))
  // A null version means the repo has no factory pipeline workflow.
  const projects = parseFactoryProjects(workflows).value.filter((p) => p.version !== null)
  return Promise.all(
    projects.flatMap((project) => {
      const repo = repos.find((r) => r.full_name === project.repo)
      return repo ? [fetchCard(repo, project.version)] : []
    }),
  )
}
