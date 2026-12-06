import { Badge } from '@/components/ui/badge'
import type { Question } from '@/lib/factory/blocked'

/** Options of one question: letter, name, description and the recommendation mark. */
export function QuestionOptions({ question }: { question: Question }) {
  return (
    <ul className="flex flex-col gap-2 px-(--card-spacing)">
      {question.options.map((option, index) => (
        <li key={option.letter} className="flex flex-col gap-2 rounded-lg p-3 text-sm ring-1 ring-foreground/10">
          <div className="flex items-center gap-2 font-medium">
            <span
              aria-hidden="true"
              className="flex size-6 flex-none items-center justify-center rounded-md bg-muted text-xs font-medium"
            >
              {option.letter}
            </span>
            <span>{option.name}</span>
            {question.recommended === index && <Badge variant="secondary">rekomendacja</Badge>}
          </div>
          {option.description !== '' && <p className="text-muted-foreground">{option.description}</p>}
        </li>
      ))}
    </ul>
  )
}
