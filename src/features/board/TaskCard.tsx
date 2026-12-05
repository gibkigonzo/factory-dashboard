import { Card } from '@/components/ui/card'
import type { BoardTask } from '@/lib/factory/boardModel'

export function TaskCard({ task }: { task: BoardTask }) {
  return (
    <li>
      <Card size="sm" className="relative">
        <h3 className="px-(--card-spacing) font-heading text-base/snug font-medium">
          <a
            href={task.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-sm outline-none after:absolute after:inset-0 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="text-muted-foreground tabular-nums">#{task.number}</span> {task.title}
          </a>
        </h3>
      </Card>
    </li>
  )
}
