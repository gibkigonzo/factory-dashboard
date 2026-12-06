import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { TaskQuestion } from '@/lib/factory/blocked'
import { QuestionOptions } from './QuestionOptions'

function describe(question: TaskQuestion): string {
  const who =
    question.stage === 'plan' ? 'Planer potrzebuje decyzji, zanim powstanie plan.' : 'Taśma potrzebuje decyzji.'
  const target = question.stage === 'implement' ? 'do PR' : 'do issue'
  return question.command === '' ? who : `${who} Odpowiedź trafi ${target} jako ${question.command}.`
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
