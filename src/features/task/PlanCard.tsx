import { Check } from 'lucide-react'
import { CardListItem } from '@/components/CardListItem'
import { CommandNotice } from '@/components/CommandNotice'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { canOfferCommand } from '@/lib/factory/commands'
import { planEstimate, type Plan } from '@/lib/factory/plan'
import type { TaskDetails } from '@/lib/github/fetchTask'
import { useSendCommand } from '@/lib/github/useSendCommand'

interface PlanCardProps {
  plan: Plan | null
  repo: string
  task: Pick<TaskDetails, 'number' | 'labels' | 'open' | 'pr'>
  dataUpdatedAt: number
}

/** Karta „Plan”: podsumowanie, szacunek i decyzje planera; przy planie czekającym na zgodę „Zatwierdź plan”. */
export function PlanCard({ plan, repo, task, dataUpdatedAt }: PlanCardProps) {
  const commands = useSendCommand(repo, task.number, dataUpdatedAt)
  const canApprove =
    task.open &&
    canOfferCommand('/approve', {
      place: 'issue',
      labels: task.labels,
      hasOpenFactoryPr: task.pr?.open === true,
      taskOpen: task.open,
      lineStopped: false,
    })
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Plan</h2>
        </CardTitle>
      </CardHeader>
      <div className="flex flex-col gap-4 px-(--card-spacing)">
        {plan === null && <p className="text-muted-foreground">Zadanie nie ma jeszcze planu.</p>}
        {plan !== null && (
          <>
            <p>{plan.summary}</p>
            <p className="text-muted-foreground">{planEstimate(plan)}</p>
            {plan.decisions.length > 0 && (
              <>
                <p className="font-medium">Decyzje</p>
                <ul className="flex flex-col">
                  {plan.decisions.map((decision) => (
                    <CardListItem key={decision.choice}>
                      <div className="font-medium">{decision.choice}</div>
                      {decision.reason !== '' && <p className="text-muted-foreground">{decision.reason}</p>}
                      {decision.rejected.length > 0 && (
                        <p className="text-muted-foreground">Odrzucone: {decision.rejected.join('; ')}</p>
                      )}
                    </CardListItem>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        {canApprove && (
          <>
            {plan !== null && plan.dependencies.length > 0 && (
              <>
                <p className="font-medium">Nowe zależności</p>
                <ul aria-label="Nowe zależności" className="flex flex-col">
                  {plan.dependencies.map((dependency) => (
                    <CardListItem key={`${dependency.ecosystem}:${dependency.name}`}>
                      <p>
                        <span className="font-medium">{dependency.name}</span>{' '}
                        <span className="text-muted-foreground">
                          {dependency.version} · {dependency.ecosystem}
                        </span>
                      </p>
                    </CardListItem>
                  ))}
                </ul>
              </>
            )}
            <Button
              type="button"
              className="w-full"
              disabled={commands.sent || commands.pending}
              onClick={() => void commands.send('/approve')}
            >
              <Check aria-hidden="true" />
              Zatwierdź plan
            </Button>
            {commands.sent && <CommandNotice kind="sent" />}
            {commands.error && <CommandNotice kind="error" />}
          </>
        )}
      </div>
    </Card>
  )
}
