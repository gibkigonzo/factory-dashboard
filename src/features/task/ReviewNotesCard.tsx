import { CardListItem } from '@/components/CardListItem'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import type { FollowUp } from '@/lib/factory/followUp'

/** Karta „Uwagi recenzentów”: uwagi, które zostały po ostatniej rundzie. */
export function ReviewNotesCard({ notes }: { notes: FollowUp[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Uwagi recenzentów</h2>
        </CardTitle>
      </CardHeader>
      <div className="px-(--card-spacing)">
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
      </div>
    </Card>
  )
}
