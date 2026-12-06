import { Ban, MessageCircleQuestionMark, SearchX, TriangleAlert } from 'lucide-react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { StateCard } from '@/components/StateCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { QUESTION_MARKER } from '@/lib/factory/board'
import type { TaskDetails } from '@/lib/github/fetchTask'
import { useTask } from '@/lib/github/useTask'
import { BlockedCard } from './BlockedCard'
import { PlanCard } from './PlanCard'
import { QuestionCard } from './QuestionCard'
import { RiskCard } from './RiskCard'
import { SpecCard } from './SpecCard'
import { TaskFactsCard } from './TaskFactsCard'

function AttentionBadge({ task }: { task: TaskDetails }) {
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
        Zablokowane
      </Badge>
    )
  }
  return null
}

export function TaskPage() {
  const { owner = '', repo = '', number = '' } = useParams()
  const fullName = `${owner}/${repo}`
  const taskNumber = Number(number)
  const { data, isError, refetch } = useTask(fullName, taskNumber)
  const back = { to: `/projects/${owner}/${repo}`, label: repo }

  if (data === undefined && !isError) {
    return (
      <>
        <PageHeader title={`#${number}`} back={back} />
        <p role="status" className="text-base text-muted-foreground">
          Wczytuję zadanie…
        </p>
      </>
    )
  }
  if (data === undefined) {
    return (
      <>
        <PageHeader title={`#${number}`} back={back} />
        <StateCard
          icon={TriangleAlert}
          tone="destructive"
          role="alert"
          title="Nie udało się wczytać zadania"
          description="Sprawdź połączenie i spróbuj ponownie."
        >
          <Button variant="outline" onClick={() => void refetch()}>
            Spróbuj ponownie
          </Button>
        </StateCard>
      </>
    )
  }
  if (data === null) {
    return (
      <>
        <PageHeader title={`#${number}`} back={back} />
        <StateCard
          icon={SearchX}
          title="Nie ma takiego zadania"
          description={`W projekcie ${fullName} nie ma zadania o numerze ${number}.`}
        />
      </>
    )
  }
  return (
    <>
      <PageHeader title={`#${data.number} ${data.title}`} back={back} status={<AttentionBadge task={data} />} />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
        <aside aria-label="Zadanie" className="flex flex-col gap-4 lg:sticky lg:top-8 lg:order-1">
          <TaskFactsCard task={data} />
        </aside>
        <div className="flex flex-col gap-4">
          {data.attention?.kind === 'question' && <QuestionCard question={data.attention.question} />}
          {data.attention?.kind === 'blocked' && <BlockedCard block={data.attention.block} />}
          <RiskCard risk={data.risk} />
          <PlanCard plan={data.plan} />
          <SpecCard spec={data.spec} />
        </div>
      </div>
    </>
  )
}
