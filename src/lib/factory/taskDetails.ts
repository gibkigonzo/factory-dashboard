import { trustedComments, type PrComment } from './blocks'

export interface Spec {
  goal: string | null
  criteria: string[]
}

const SCREENSHOTS_MARKER = '<!-- factory:screenshots'

/** Text of the `##`/`###` section whose heading starts with `title`, up to the next heading. */
function section(body: string, title: string): string | null {
  const lines = body.split(/\r?\n/)
  const start = lines.findIndex((line) => {
    const match = /^#{2,3}\s+(.+?)\s*$/.exec(line)
    return match !== null && (match[1] ?? '').toLowerCase().startsWith(title.toLowerCase())
  })
  if (start === -1) return null
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => /^#{1,6}\s/.test(line))
  return (end === -1 ? rest : rest.slice(0, end)).join('\n').trim()
}

/** Goal and acceptance criteria from the issue body; a missing section gives `null` / an empty list. */
export function parseSpec(body: string | null): Spec {
  const text = body ?? ''
  const goal = section(text, 'Cel') || null
  const criteria = (section(text, 'Kryteria akceptacji') ?? '')
    .split('\n')
    .map((line) => /^\s*[-*]\s+(?:\[[ xX]\]\s*)?(.+?)\s*$/.exec(line)?.[1])
    .filter((item): item is string => item !== undefined && item !== '')
  return { goal, criteria }
}

/** Link to the newest screenshots comment of the PR, `null` when there is none. */
export function screenshotsUrl(repo: string, pr: number, comments: PrComment[]): string | null {
  const comment = trustedComments(comments).find((c) => c.body.includes(SCREENSHOTS_MARKER))
  return comment ? `https://github.com/${repo}/pull/${pr}#issuecomment-${comment.id}` : null
}

/** Newest run log address (`actions/runs/<id>`) written by a trusted author, `null` when there is none. */
export function runLogUrl(repo: string, comments: PrComment[]): string | null {
  const escaped = repo.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`https://github\\.com/${escaped}/actions/runs/\\d+(?![\\d/])`, 'g')
  for (const comment of trustedComments(comments)) {
    const found = comment.body.match(pattern)
    if (found) return found[found.length - 1] ?? null
  }
  return null
}

const STAGE_NAMES: Record<string, string> = { plan: 'plan', implement: 'implementacja', queue: 'kolejka' }

/** Polish display name of a factory stage; unknown stages are shown as they are. */
export function stageName(stage: string): string {
  return STAGE_NAMES[stage] ?? stage
}
