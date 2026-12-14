import { taskNumberFromBranch } from '../factory/tasks'
import { projectBoard, type BoardIssue, type BoardPr, type ProjectBoard } from '../factory/boardModel'
import {
  fetchIssues,
  fetchJournal,
  fetchOpenPulls,
  fetchPrComments,
  withoutPulls,
  type IssueItem,
  type PullItem,
} from './githubData'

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
  const [openItems, closedItems, pulls, journal] = await Promise.all([
    fetchIssues(repo, 'open'),
    fetchIssues(repo, 'closed'),
    fetchOpenPulls(repo),
    fetchJournal(repo),
  ])
  const prs = await Promise.all(pulls.map((pr) => fetchBoardPr(repo, pr)))
  return projectBoard({
    repo,
    openIssues: toBoardIssues(openItems),
    closedIssues: toBoardIssues(closedItems),
    prs,
    journal,
  })
}
