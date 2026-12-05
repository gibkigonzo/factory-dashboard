import { parseJournal } from '../factory/journal'
import { taskNumberFromBranch } from '../factory/tasks'
import { projectBoard, type BoardIssue, type BoardPr, type ProjectBoard } from '../factory/boardModel'
import {
  PER_PAGE,
  decode,
  fetchIssues,
  fetchPrComments,
  getOrNull,
  withoutPulls,
  type ContentsFile,
  type IssueItem,
} from './githubData'
import { githubRequest } from './request'

interface PullItem {
  number: number
  body: string | null
  head: { ref: string }
  user: { login: string }
}

function toBoardIssues(items: IssueItem[]): BoardIssue[] {
  return withoutPulls(items).map((i) => ({
    number: i.number,
    state: i.state,
    labels: i.labels,
    title: i.title,
    body: i.body,
    createdAt: i.created_at ?? null,
    closedAt: i.closed_at ?? null,
  }))
}

async function fetchBoardPr(repo: string, pr: PullItem): Promise<BoardPr> {
  const base = { number: pr.number, branch: pr.head.ref, body: pr.body, author: pr.user.login }
  if (taskNumberFromBranch(pr.head.ref) === null) return { ...base, comments: [] }
  return { ...base, comments: await fetchPrComments(repo, pr.number) }
}

/** Board model of one project; any request error rejects the whole call. */
export async function fetchProjectBoard(repo: string): Promise<ProjectBoard> {
  const [openItems, closedItems, pulls, journalFile] = await Promise.all([
    fetchIssues(repo, 'open'),
    fetchIssues(repo, 'closed'),
    githubRequest<PullItem[]>({ method: 'GET', path: `/repos/${repo}/pulls`, query: [['state', 'open'], PER_PAGE] }),
    getOrNull<ContentsFile>(`/repos/${repo}/contents/journal.json`, [['ref', 'factory-journal']]),
  ])
  const prs = await Promise.all(pulls.map((pr) => fetchBoardPr(repo, pr)))
  return projectBoard({
    repo,
    openIssues: toBoardIssues(openItems),
    closedIssues: toBoardIssues(closedItems),
    prs,
    journal: parseJournal(repo, journalFile ? decode(journalFile) : null).value,
  })
}
