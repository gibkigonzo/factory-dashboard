import { CardListItem } from '@/components/CardListItem'
import { RiskBadge } from '@/components/RiskBadge'
import { SectionCard } from '@/components/SectionCard'
import type { RiskAssessment } from '@/lib/factory/risk'

/** Karta „Ryzyko”: najważniejszy powód i wyniki reguł oceny. */
export function RiskCard({ risk }: { risk: RiskAssessment | null }) {
  return (
    <SectionCard title="Ryzyko">
      {risk === null && <p className="text-muted-foreground">Zadanie nie ma jeszcze oceny ryzyka.</p>}
      {risk !== null && (
        <>
          <p className="rounded-lg bg-muted p-3">Najważniejszy powód: {risk.top}</p>
          <ul className="flex flex-col">
            {risk.rules.map((rule) => (
              <CardListItem key={rule.rule}>
                <div className="flex items-center justify-between gap-2 font-medium">
                  <span>{rule.name}</span>
                  <RiskBadge level={rule.level} />
                </div>
                {rule.reasons.map((reason) => (
                  <p key={reason} className="text-muted-foreground">
                    {reason}
                  </p>
                ))}
              </CardListItem>
            ))}
          </ul>
        </>
      )}
    </SectionCard>
  )
}
