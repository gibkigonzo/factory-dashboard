import type { GithubIssue } from './tasks'

export type LineState = { stopped: false } | { stopped: true; issue: number }

/** Open issues with the `factory:stopped` label: the single rule of a stopped line. */
export function stoppedIssues<T extends GithubIssue>(issues: T[]): T[] {
  return issues.filter((i) => i.state === 'open' && i.labels.some((l) => l.name === 'factory:stopped'))
}

export function lineState(issues: GithubIssue[]): LineState {
  const numbers = stoppedIssues(issues).map((i) => i.number)
  return numbers.length > 0 ? { stopped: true, issue: Math.min(...numbers) } : { stopped: false }
}
