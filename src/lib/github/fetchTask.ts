import { taskAttention, type TaskAttention } from '../factory/blocked'
import { taskCost } from '../factory/costs'
import { parsePlan, type Plan } from '../factory/plan'
import { parseRiskAssessment, type RiskAssessment } from '../factory/risk'
import { taskNumberFromBranch } from '../factory/tasks'
import { parseSpec, runLogUrl, screenshotsUrl, type Spec } from '../factory/taskDetails'
import { PER_PAGE, fetchPrComments, getOrNull, type IssueItem } from './githubData'
import { githubRequest } from './request'

interface PullItem {
  number: number
  head: { ref: string }
  state?: string
  body?: string | null
  user?: { login: string }
}

export interface TaskDetails {
  number: number
  title: string
  issueUrl: string
  spec: Spec
  plan: Plan | null
  labels: string[]
  open: boolean
  attention: TaskAttention | null
  risk: RiskAssessment | null
  pr: { number: number; url: string; open: boolean } | null
  screenshotsUrl: string | null
  runLogUrl: string | null
  cost: number | null
}

/** Details of task `number`; `null` when the issue does not exist or is a pull request. Errors reject the call. */
export async function fetchTask(repo: string, number: number): Promise<TaskDetails | null> {
  const [issue, pulls] = await Promise.all([
    getOrNull<IssueItem>(`/repos/${repo}/issues/${number}`),
    githubRequest<PullItem[]>({
      method: 'GET',
      path: `/repos/${repo}/pulls`,
      query: [['state', 'all'], ['sort', 'updated'], ['direction', 'desc'], PER_PAGE],
    }),
  ])
  if (!issue || issue.pull_request !== undefined) return null
  const labels = issue.labels.map((label) => label.name)
  const pull = pulls.find((p) => taskNumberFromBranch(p.head.ref) === number)
  const [issueComments, prComments] = await Promise.all([
    fetchPrComments(repo, number),
    pull ? fetchPrComments(repo, pull.number) : Promise.resolve([]),
  ])
  return {
    number,
    title: issue.title,
    issueUrl: `https://github.com/${repo}/issues/${number}`,
    spec: parseSpec(issue.body),
    plan: parsePlan(issueComments),
    labels,
    open: issue.state === 'open',
    attention: taskAttention(labels, issueComments),
    risk: pull ? parseRiskAssessment(prComments, { repo, number: pull.number }) : null,
    pr: pull
      ? { number: pull.number, url: `https://github.com/${repo}/pull/${pull.number}`, open: pull.state === 'open' }
      : null,
    screenshotsUrl: pull ? screenshotsUrl(repo, pull.number, prComments) : null,
    runLogUrl: runLogUrl(repo, [...issueComments, ...prComments]),
    cost: taskCost(
      repo,
      { number, comments: issueComments },
      pull
        ? {
            number: pull.number,
            body: { body: pull.body ?? '', user: { login: pull.user?.login ?? '' } },
            comments: prComments,
          }
        : null,
    ),
  }
}
