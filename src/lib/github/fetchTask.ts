import { taskAttention, type TaskAttention } from '../factory/blocked'
import { taskCost } from '../factory/costs'
import { parseFollowUps, type FollowUp } from '../factory/followUp'
import { parsePlan, type Plan } from '../factory/plan'
import type { PrComment } from '../factory/blocks'
import { parseReview, prRound, type Review } from '../factory/review'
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
  labels?: { name: string }[]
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
  followUps: FollowUp[]
  pr: { number: number; url: string; open: boolean; round: number | null } | null
  review: Pick<Review, 'level' | 'action'> | null
  screenshotsUrl: string | null
  runLogUrl: string | null
  cost: number | null
}

function reviewOf(repo: string, pr: number | undefined, comments: PrComment[]): TaskDetails['review'] {
  const review = pr === undefined ? null : parseReview({ repo, number: pr }, comments)
  return review ? { level: review.level, action: review.action } : null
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
    followUps: pull && pull.state === 'open' ? parseFollowUps(prComments, { repo, number: pull.number }) : [],
    pr: pull
      ? {
          number: pull.number,
          url: `https://github.com/${repo}/pull/${pull.number}`,
          open: pull.state === 'open',
          round: prRound((pull.labels ?? []).map((label) => label.name)),
        }
      : null,
    review: reviewOf(repo, pull?.number, prComments),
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
