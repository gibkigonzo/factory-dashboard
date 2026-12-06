import { RiskBadge } from '@/components/RiskBadge'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import type { RiskAssessment } from '@/lib/factory/risk'

/** Karta „Ryzyko”: najważniejszy powód i wyniki reguł oceny. */
export function RiskCard({ risk }: { risk: RiskAssessment | null }) {
  return (
    <Card className="gap-3 text-base">
      <CardHeader>
        <CardTitle>
          <h2>Ryzyko</h2>
        </CardTitle>
      </CardHeader>
      <div className="flex flex-col gap-3 px-(--card-spacing)">
        {risk === null && <p className="text-muted-foreground">Zadanie nie ma jeszcze oceny ryzyka.</p>}
        {risk !== null && (
          <>
            <p className="rounded-lg bg-muted p-3">Najważniejszy powód: {risk.top}</p>
            <ul className="flex flex-col">
              {risk.rules.map((rule) => (
                <li
                  key={rule.rule}
                  className="flex flex-col gap-1 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 font-medium">
                    <span>{rule.name}</span>
                    <RiskBadge level={rule.level} />
                  </div>
                  {rule.reasons.map((reason) => (
                    <p key={reason} className="text-muted-foreground">
                      {reason}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Card>
  )
}
