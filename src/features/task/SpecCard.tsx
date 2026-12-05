import { Check } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import type { Spec } from '@/lib/factory/taskDetails'

/** Karta „Spec”: cel i kryteria akceptacji z treści issue. */
export function SpecCard({ spec }: { spec: Spec }) {
  const empty = spec.goal === null && spec.criteria.length === 0
  return (
    <Card className="gap-3 text-base">
      <CardHeader>
        <CardTitle>
          <h2>Spec</h2>
        </CardTitle>
      </CardHeader>
      <div className="flex flex-col gap-3 px-(--card-spacing)">
        {empty && <p className="text-muted-foreground">Issue nie ma celu ani kryteriów akceptacji.</p>}
        {spec.goal !== null && <p>{spec.goal}</p>}
        {spec.criteria.length > 0 && (
          <>
            <p className="font-medium">Kryteria akceptacji</p>
            <ul className="flex flex-col gap-2">
              {spec.criteria.map((criterion) => (
                <li key={criterion} className="flex gap-2">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span>{criterion}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Card>
  )
}
