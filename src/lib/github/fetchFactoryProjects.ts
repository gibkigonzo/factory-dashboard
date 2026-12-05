import { parseFactoryProjects, type RepoWorkflows } from '../factory/project'
import { parseJournal } from '../factory/journal'
import { projectCard, type CardIssue, type CardPr, type ProjectCard } from '../factory/projectCard'
import { githubRequest } from './request'
import {
  PER_PAGE,
  currentVerdictAction,
  decode,
  fetchIssues,
  fetchPrComments,
  getOrNull,
  type ContentsFile,
} from './githubData'

interface RepoItem {
  full_name: string
  pushed_at: string
  archived: boolean
}

interface ContentsEntry {
  path: string
  type: string
}

interface PullItem {
  number: number
  updated_at: string
  head: { ref: string }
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
  const comments = await fetchPrComments(repo, pr.number)
  return { ...base, verdict: currentVerdictAction(repo, pr.number, comments) }
}

async function fetchCard(repo: RepoItem, version: string | null): Promise<ProjectCard> {
  const name = repo.full_name
  const [issues, pulls, journalFile] = await Promise.all([
    fetchIssues(name, 'open'),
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
