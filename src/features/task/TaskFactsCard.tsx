import { cn } from 'cn'
import { ExternalLink, FileText, GitMerge, Image } from 'lucide-react'
import type { ReactNode } from 'react'
import { VerdictButtons } from '@/components/VerdictButtons'
import { canOfferCommand, canResumeTask, type CommandContext } from '@/lib/factory/commands'
import { useSendCommand } from '@/lib/github/useSendCommand'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { costText } from '@/features/board/format'
import { levelDescription, MAX_REVIEW_ROUNDS } from '@/lib/factory/review'
import { stageName } from '@/lib/factory/taskDetails'
import type { TaskDetails } from '@/lib/github/fetchTask'

function stageOf(task: TaskDetails): string | null {
  const { attention } = task
  let stage: string | null | undefined = null
  if (attention?.kind === 'question') stage = attention.question?.stage
  if (attention?.kind === 'blocked') stage = attention.block?.stage
  return stage ? stageName(stage) : null
}

function ExternalAction({
  href,
  icon,
  variant = 'ghost',
  disabled = false,
  children,
}: {
  href: string
  disabled?: boolean
  icon: ReactNode
  variant?: 'ghost' | 'default'
  children: string
}) {
  return (
    <a
      href={disabled ? undefined : href}
      target={disabled ? undefined : '_blank'}
      rel={disabled ? undefined : 'noreferrer'}
      aria-disabled={disabled ? 'true' : undefined}
      className={cn(buttonVariants({ variant }), 'aria-disabled:pointer-events-none aria-disabled:opacity-50')}
    >
      {icon}
      {children}
    </a>
  )
}

/** Verdict buttons for the open PR `pr`; availability comes from the command rules. */
function TaskDecision({
  repo,
  pr,
  dataUpdatedAt,
  mergeUrl,
}: {
  repo: string
  pr: number
  dataUpdatedAt: number
  mergeUrl: string | null
}) {
  const commands = useSendCommand(repo, pr, dataUpdatedAt)
  // Rendered only for an open PR: the task is open with a factory PR, and /change and /reject need nothing else.
  const ctx = {
    place: 'pr',
    labels: [],
    hasOpenFactoryPr: true,
    taskOpen: true,
    lineStopped: false,
  } satisfies Omit<CommandContext, 'text'>
  const canChange = canOfferCommand('/change', ctx)
  const canReject = canOfferCommand('/reject', ctx)
  return (
    <VerdictButtons
      change={canChange}
      reject={canReject}
      onSend={commands.send}
      primary={
        mergeUrl !== null && (
          <ExternalAction
            href={mergeUrl}
            icon={<GitMerge aria-hidden="true" />}
            variant="default"
            disabled={commands.sent}
          >
            Scal na GitHubie
          </ExternalAction>
        )
      }
      pending={commands.pending}
      sent={commands.sent}
      error={commands.error}
    />
  )
}

/** „Wznów zadanie” and „Odrzuć” (to the issue) for a blocked task; availability comes from the command rules. */
function BlockedDecision({
  task,
  repo,
  dataUpdatedAt,
}: {
  task: Pick<TaskDetails, 'number' | 'labels' | 'open' | 'pr'>
  repo: string
  dataUpdatedAt: number
}) {
  const commands = useSendCommand(repo, task.number, dataUpdatedAt)
  const canReject = canOfferCommand('/reject', {
    place: 'issue',
    labels: task.labels,
    hasOpenFactoryPr: task.pr?.open === true,
    taskOpen: task.open,
    lineStopped: false,
  })
  const canResume = canResumeTask(task.labels, task.open)
  if (!canResume && !canReject) return null
  return (
    <VerdictButtons
      change={false}
      reject={task.open && canReject}
      onSend={commands.send}
      onResume={canResume ? commands.resume : undefined}
      pending={commands.pending}
      sent={commands.sent}
      error={commands.error}
    />
  )
}

/**
 * Karta „Zadanie”: PR, etap, koszt i linki na GitHuba (issue, zrzuty ekranu, log przebiegu).
 * Przy otwartym PR to karta „Twoja decyzja” z przyciskami komend.
 */
export function TaskFactsCard({
  task,
  repo,
  dataUpdatedAt,
}: {
  task: TaskDetails
  repo: string
  dataUpdatedAt: number
}) {
  const blocked = task.attention?.kind === 'blocked'
  const stage = stageOf(task)
  const hasFacts = task.pr !== null || stage !== null || task.cost !== null
  const open = task.pr?.open === true
  const decision = open && (task.review?.action === 'review' || task.review?.action === 'split')
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{decision ? 'Twoja decyzja' : 'Zadanie'}</h2>
        </CardTitle>
        {blocked && <CardDescription>Wznów, gdy przeszkoda zniknie: zadanie wróci do kolejki.</CardDescription>}
        {decision && task.review && <CardDescription>{levelDescription(task.review.level)}</CardDescription>}
      </CardHeader>
      <div className="flex flex-col gap-3 px-(--card-spacing)">
        {blocked && <BlockedDecision task={task} repo={repo} dataUpdatedAt={dataUpdatedAt} />}
        {!blocked && open && task.pr && (
          <TaskDecision
            repo={repo}
            pr={task.pr.number}
            dataUpdatedAt={dataUpdatedAt}
            mergeUrl={decision ? task.pr.url : null}
          />
        )}
        {hasFacts && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            {task.pr && (
              <>
                <dt className="text-muted-foreground">PR</dt>
                <dd className="text-right tabular-nums">
                  <a href={task.pr.url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                    #{task.pr.number}
                  </a>
                </dd>
              </>
            )}
            {task.pr?.round != null && (
              <>
                <dt className="text-muted-foreground">Runda</dt>
                <dd className="text-right tabular-nums">
                  {task.pr.round} z {MAX_REVIEW_ROUNDS}
                </dd>
              </>
            )}
            {stage !== null && (
              <>
                <dt className="text-muted-foreground">Etap</dt>
                <dd className="text-right">{stage}</dd>
              </>
            )}
            {task.cost !== null && (
              <>
                <dt className="text-muted-foreground">Koszt</dt>
                <dd className="text-right tabular-nums">{costText(task.cost)}</dd>
              </>
            )}
          </dl>
        )}
        {!task.pr && !(blocked && task.runLogUrl) && (
          <ExternalAction href={task.issueUrl} icon={<ExternalLink aria-hidden="true" />}>
            Issue na GitHubie
          </ExternalAction>
        )}
        {task.screenshotsUrl && (
          <ExternalAction href={task.screenshotsUrl} icon={<Image aria-hidden="true" />}>
            Zrzuty ekranu
          </ExternalAction>
        )}
        {task.runLogUrl && (
          <ExternalAction href={task.runLogUrl} icon={<FileText aria-hidden="true" />}>
            Log przebiegu
          </ExternalAction>
        )}
      </div>
    </Card>
  )
}
