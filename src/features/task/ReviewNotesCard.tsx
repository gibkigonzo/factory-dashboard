import { CardListItem } from '@/components/CardListItem'
import { Badge } from '@/components/ui/badge'
import { SectionCard } from '@/components/SectionCard'
import type { FollowUp } from '@/lib/factory/followUp'

/** Karta „Uwagi recenzentów”: uwagi, które zostały po ostatniej rundzie. */
export function ReviewNotesCard({ notes }: { notes: FollowUp[] }) {
  return (
    <SectionCard title="Uwagi recenzentów">
      <ul className="flex flex-col">
        {notes.map((note, index) => (
          <CardListItem key={index}>
            <div className="flex items-center justify-between gap-2 font-medium">
              <span>{note.perspective}</span>
              <Badge variant="outline">{note.level}</Badge>
            </div>
            <p className="text-muted-foreground">{note.summary}</p>
          </CardListItem>
        ))}
      </ul>
    </SectionCard>
  )
}
