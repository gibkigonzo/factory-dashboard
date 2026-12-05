import { cn } from 'cn'
import { ExternalLink, FileText, Image } from 'lucide-react'
import type { ReactNode } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import type { TaskDetails } from '@/lib/github/fetchTask'

function ExternalAction({ href, icon, children }: { href: string; icon: ReactNode; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(buttonVariants({ variant: 'ghost' }), 'min-h-11 justify-start lg:min-h-8')}
    >
      {icon}
      {children}
    </a>
  )
}

/** Karta „Zadanie”: PR i linki na GitHuba (issue, zrzuty ekranu, log przebiegu). */
export function TaskFactsCard({ task }: { task: TaskDetails }) {
  return (
    <Card className="text-base">
      <CardHeader>
        <CardTitle>
          <h2>Zadanie</h2>
        </CardTitle>
      </CardHeader>
      <div className="flex flex-col gap-3 px-(--card-spacing)">
        {task.pr && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="text-muted-foreground">PR</dt>
            <dd className="text-right tabular-nums">
              <a href={task.pr.url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                #{task.pr.number}
              </a>
            </dd>
          </dl>
        )}
        {!task.pr && (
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
