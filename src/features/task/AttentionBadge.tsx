import { Ban, MessageCircleQuestionMark } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { BLOCKED_TITLE, QUESTION_MARKER } from '@/lib/factory/board'
import type { TaskDetails } from '@/lib/github/fetchTask'

/** Header badge showing what the task waits for: a question to the owner or a block. */
export function AttentionBadge({ task }: { task: TaskDetails }) {
  if (task.attention?.kind === 'question') {
    return (
      <Badge variant="outline">
        <MessageCircleQuestionMark aria-hidden="true" />
        {QUESTION_MARKER}
      </Badge>
    )
  }
  if (task.attention?.kind === 'blocked') {
    return (
      <Badge variant="destructive">
        <Ban aria-hidden="true" />
        {BLOCKED_TITLE}
      </Badge>
    )
  }
  return null
}
