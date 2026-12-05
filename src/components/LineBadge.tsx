import { CircleX, Clock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { lineStatusText, type LineStatus } from '@/lib/factory/card'

/** Status badge of the factory line: running, limit until a time, or stopped. */
export function LineBadge({ line }: { line: LineStatus }) {
  const text = lineStatusText(line)
  if (line.kind === 'stopped') {
    return (
      <Badge variant="destructive">
        <CircleX aria-hidden="true" />
        {text}
      </Badge>
    )
  }
  if (line.kind === 'limit') {
    return (
      <Badge variant="outline">
        <Clock aria-hidden="true" />
        {text}
      </Badge>
    )
  }
  return (
    <Badge variant="outline">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {text}
    </Badge>
  )
}
