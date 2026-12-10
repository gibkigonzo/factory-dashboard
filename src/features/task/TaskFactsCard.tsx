import { cn } from 'cn'
import { ExternalLink, FileText, Image } from 'lucide-react'
import type { ReactNode } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { costText } from '@/features/board/format'
import type { TaskDetails } from '@/lib/github/fetchTask'

const STAGES: Record<string, string> = { plan: 'plan', implement: 'implementacja', queue: 'kolejka' }

function stageOf(task: TaskDetails): string | null {
  const { attention } = task
  let stage: string | null | undefined = null
  if (attention?.kind === 'question') stage = attention.question?.stage
  if (attention?.kind === 'blocked') stage = attention.block?.stage
  return stage ? (STAGES[stage] ?? stage) : null
}

function ExternalAction({ href, icon, children }: { href: string; icon: ReactNode; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(buttonVariants({ variant: 'ghost' }), 'min-h-11 lg:min-h-8')}
    >
      {icon}
      {children}
    </a>
  )
}

/** Karta „Zadanie”: PR, etap, koszt i linki na GitHuba (issue, zrzuty ekranu, log przebiegu). */
export function TaskFactsCard({ task }: { task: TaskDetails }) {
  const blocked = task.attention?.kind === 'blocked'
  const stage = stageOf(task)
  const hasFacts = task.pr !== null || stage !== null || task.cost !== null
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Zadanie</h2>
        </CardTitle>
        {blocked && <CardDescription>Wznów, gdy przeszkoda zniknie: zadanie wróci do kolejki.</CardDescription>}
      </CardHeader>
      <div className="flex flex-col gap-3 px-(--card-spacing)">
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
