import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { LineBadge } from '@/components/LineBadge'
import { Card, CardTitle } from '@/components/ui/card'
import type { ProjectCard as ProjectCardData } from '@/lib/factory/projectCard'
import { relativeTime } from '@/lib/relativeTime'

interface ProjectCardProps {
  card: ProjectCardData
}

function Counter({ label, value, attention = false }: { label: string; value: number; attention?: boolean }) {
  const highlighted = attention && value > 0
  return (
    <div
      className={`flex flex-col-reverse rounded-lg px-3 py-2 ${highlighted ? 'bg-card ring-1 ring-foreground ring-inset' : 'bg-muted'}`}
    >
      <dt className={`text-xs/4 ${highlighted ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</dt>
      <dd className="text-lg/7 font-medium tabular-nums">{value}</dd>
    </div>
  )
}

export function ProjectCard({ card }: ProjectCardProps) {
  const name = card.repo.split('/').pop() ?? card.repo
  const { line, counters } = card

  return (
    <Card>
      <div className="flex flex-col gap-1 px-(--card-spacing)">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <CardTitle>
            <h2>
              <Link
                to={`/projects/${card.repo}`}
                className="inline-flex items-center gap-1 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {name}
                <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </Link>
            </h2>
          </CardTitle>
          <LineBadge line={line} />
        </div>
        <p className="text-muted-foreground">Ostatnia aktywność {relativeTime(card.lastActivity)}</p>
      </div>
      {line.kind === 'stopped' && <p className="px-(--card-spacing) text-muted-foreground">Powód: {line.reason}</p>}
      {line.kind === 'limit' && (
        <p className="px-(--card-spacing) text-muted-foreground">Limit subskrypcji: etapy ruszą same o {line.until}.</p>
      )}
      <dl className="grid grid-cols-3 gap-2 px-(--card-spacing)">
        <Counter label="W toku" value={counters.inProgress} />
        <Counter label="Twoja decyzja" value={counters.yourDecision} attention />
        <Counter label="Zablokowane" value={counters.blocked} />
      </dl>
    </Card>
  )
}
