import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { TaskQuestion } from '@/lib/factory/blocked'
import { commandAvailability } from '@/lib/factory/commands'
import type { TaskDetails } from '@/lib/github/fetchTask'
import { useSendCommand } from '@/lib/github/useSendCommand'
import { OtherAnswer } from './OtherAnswer'
import { QuestionOptions } from './QuestionOptions'

function describe(question: TaskQuestion): string {
  const who =
    question.stage === 'plan' ? 'Planer potrzebuje decyzji, zanim powstanie plan.' : 'Taśma potrzebuje decyzji.'
  const target = question.stage === 'implement' ? 'do PR' : 'do issue'
  return question.command === '' ? who : `${who} Odpowiedź trafi ${target} jako ${question.command}.`
}

const ERROR_TEXT = 'Nie udało się wysłać. Spróbuj ponownie.'

interface QuestionCardProps {
  question: TaskQuestion | null
  repo: string
  task: Pick<TaskDetails, 'number' | 'labels' | 'open' | 'pr'>
  dataUpdatedAt: number
}

/** Karta pytania taśmy do właściciela: opcje z literą, nazwą i opisem oraz przyciski odpowiedzi (`/plan`). */
export function QuestionCard({ question, repo, task, dataUpdatedAt }: QuestionCardProps) {
  const commands = useSendCommand(repo, task.number, dataUpdatedAt)
  if (question === null) {
    return (
      <Card tone="emphasis">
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
  const canAnswer =
    (question.command === '' || question.command === '/plan') &&
    commandAvailability('/plan', {
      place: 'issue',
      labels: task.labels,
      hasOpenFactoryPr: task.pr?.open === true,
      taskOpen: task.open,
      lineStopped: false,
      text: 'x',
    })?.available === true
  const many = question.questions.length > 1
  return (
    <>
      {question.questions.map((item, index) => (
        <Card key={item.text} tone="emphasis">
          <CardHeader>
            <CardTitle>
              <h2>{item.text}</h2>
            </CardTitle>
            <CardDescription>{describe(question)}</CardDescription>
          </CardHeader>
          <QuestionOptions
            question={item}
            disabled={commands.sent || commands.pending}
            onChoose={
              canAnswer ? (letter) => void commands.send('/plan', many ? `${index + 1}${letter}` : letter) : undefined
            }
          />
          {canAnswer && (
            <>
              <OtherAnswer
                onSend={(text) => commands.send('/plan', text)}
                disabled={commands.sent || commands.pending}
              />
              {commands.sent && (
                <p role="status" className="px-(--card-spacing) text-sm text-muted-foreground">
                  Wysłano. Taśma odpowie za kilka minut.
                </p>
              )}
              {commands.error && (
                <p role="alert" className="px-(--card-spacing) text-sm text-destructive">
                  {ERROR_TEXT}
                </p>
              )}
            </>
          )}
        </Card>
      ))}
    </>
  )
}
