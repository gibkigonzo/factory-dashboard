import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Question, TaskQuestion } from '@/lib/factory/blocked'

function describe(question: TaskQuestion): string {
  const who =
    question.stage === 'plan' ? 'Planer potrzebuje decyzji, zanim powstanie plan.' : 'Taśma potrzebuje decyzji.'
  const target = question.stage === 'implement' ? 'do PR' : 'do issue'
  return question.command === '' ? who : `${who} Odpowiedź trafi ${target} jako ${question.command}.`
}

function QuestionOptions({ question }: { question: Question }) {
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

/** Karta pytania taśmy do właściciela: pytanie i opcje z literą, nazwą i opisem; bez przycisków odpowiedzi. */
export function QuestionCard({ question }: { question: TaskQuestion | null }) {
  if (question === null) {
    return (
      <Card tone="emphasis" className="text-base">
        <CardHeader>
          <CardTitle>
            <h2>Pytanie do Ciebie</h2>
          </CardTitle>
        </CardHeader>
        <p className="px-(--card-spacing) text-muted-foreground">
          Nie znalazłem treści pytania. Sprawdź komentarze w issue na GitHubie.
        </p>
      </Card>
    )
  }
  return (
    <>
      {question.questions.map((item) => (
        <Card key={item.text} tone="emphasis" className="text-base">
          <CardHeader>
            <CardTitle>
              <h2>{item.text}</h2>
            </CardTitle>
            <CardDescription>{describe(question)}</CardDescription>
          </CardHeader>
          <QuestionOptions question={item} />
        </Card>
      ))}
    </>
  )
}
