import { SectionCard } from '@/components/SectionCard'
import type { TaskBlock } from '@/lib/factory/blocked'

function titleFor(stage: string): string {
  if (stage === 'implement') return 'Implementer nie dokończył zadania'
  if (stage === 'plan') return 'Planer nie dokończył planu'
  if (stage === 'queue') return 'Zadanie nie weszło do kolejki'
  return 'Zadanie stoi'
}

/** Karta z powodem blokady zadania; bez przycisków wznowienia i odrzucenia. */
export function BlockedCard({ block }: { block: TaskBlock | null }) {
  return (
    <SectionCard tone="destructive" title={block === null ? 'Zadanie jest zablokowane' : titleFor(block.stage)}>
      {block === null && (
        <p className="text-muted-foreground">Nie znalazłem powodu blokady. Sprawdź komentarze w issue na GitHubie.</p>
      )}
      {block !== null && <p>{block.reason}</p>}
      {block?.stage === 'implement' && <p className="text-muted-foreground">PR nie powstał, a recenzja nie ruszyła.</p>}
    </SectionCard>
  )
}
