import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { planEstimate, type Plan } from '@/lib/factory/plan'

/** Karta „Plan”: podsumowanie, szacunek i decyzje planera. */
export function PlanCard({ plan }: { plan: Plan | null }) {
  return (
    <Card className="gap-3 text-base">
      <CardHeader>
        <CardTitle>
          <h2>Plan</h2>
        </CardTitle>
      </CardHeader>
      <div className="flex flex-col gap-3 px-(--card-spacing)">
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
                    <li
                      key={decision.choice}
                      className="flex flex-col gap-1 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0"
                    >
                      <div className="font-medium">{decision.choice}</div>
                      {decision.reason !== '' && <p className="text-muted-foreground">{decision.reason}</p>}
                      {decision.rejected.length > 0 && (
                        <p className="text-muted-foreground">Odrzucone: {decision.rejected.join('; ')}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </Card>
  )
}
