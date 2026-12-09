import { Clock, MessageCircleQuestionMark, ThumbsDown, ThumbsUp } from 'lucide-react'
import { Link } from 'react-router'
import { QUESTION_MARKER } from '@/lib/factory/board'
import { RiskBadge } from '@/components/RiskBadge'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { BoardTask } from '@/lib/factory/boardModel'
import { costText, roundText } from './format'

function Rating({ rating }: { rating: BoardTask['rating'] }) {
  if (rating === 'agree') {
    return (
      <span role="img" aria-label="Twoja ocena: zgoda" className="inline-flex items-center text-muted-foreground">
        <ThumbsUp aria-hidden="true" className="size-4" />
      </span>
    )
  }
  if (rating === 'disagree') {
    return (
      <span role="img" aria-label="Twoja ocena: brak zgody" className="inline-flex items-center text-muted-foreground">
        <ThumbsDown aria-hidden="true" className="size-4" />
      </span>
    )
  }
  return null
}

export function TaskCard({ task, project }: { task: BoardTask; project: string }) {
  const hasMeta =
    task.badge !== undefined || task.level !== undefined || task.verdict !== undefined || task.rating !== undefined
  const hasFoot =
    task.status !== undefined || task.waitsFor !== undefined || task.round !== undefined || task.cost !== undefined
  return (
    <li>
      <Card size="sm" className="relative">
        <h3 className="px-(--card-spacing) font-heading text-base/snug font-medium">
          <Link
            to={`/projects/${project}/tasks/${task.number}`}
            className="rounded-sm outline-none after:absolute after:inset-0 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="text-muted-foreground tabular-nums">#{task.number}</span> {task.title}
          </Link>
        </h3>
        {hasMeta && (
          <div className="flex flex-wrap items-center gap-1.5 px-(--card-spacing)">
            {task.badge !== undefined && (
              <Badge variant="outline">
                {task.badge === QUESTION_MARKER && (
                  <MessageCircleQuestionMark aria-hidden="true" data-testid="question-icon" />
                )}
                {task.badge}
              </Badge>
            )}
            {task.level !== undefined && <RiskBadge level={task.level} />}
            {task.verdict !== undefined && <Badge variant="outline">{task.verdict}</Badge>}
            <Rating rating={task.rating} />
          </div>
        )}
        {hasFoot && (
          <div className="flex items-center justify-between gap-2 px-(--card-spacing) text-xs/4 text-muted-foreground">
            <span className={task.waitsFor === undefined ? undefined : 'inline-flex items-center gap-1'}>
              {task.waitsFor !== undefined && <Clock aria-hidden="true" className="size-3" />}
              {task.waitsFor !== undefined && `czeka na #${task.waitsFor}`}
              {task.status}
              {task.status !== undefined && task.round !== undefined && ' · '}
              {task.round !== undefined && roundText(task.round)}
            </span>
            {task.cost !== undefined && <span className="tabular-nums">{costText(task.cost)}</span>}
          </div>
        )}
      </Card>
    </li>
  )
}
