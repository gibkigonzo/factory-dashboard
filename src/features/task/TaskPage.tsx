import { SearchX, TriangleAlert } from 'lucide-react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { RiskBadge } from '@/components/RiskBadge'
import { StateCard } from '@/components/StateCard'
import { Button } from '@/components/ui/button'
import { useTask } from '@/lib/github/useTask'
import { AttentionBadge } from './AttentionBadge'
import { BlockedCard } from './BlockedCard'
import { PlanCard } from './PlanCard'
import { QuestionCard } from './QuestionCard'
import { RiskCard } from './RiskCard'
import { SpecCard } from './SpecCard'
import { TaskFactsCard } from './TaskFactsCard'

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
      <PageHeader
        title={`#${data.number} ${data.title}`}
        back={back}
        status={
          <>
            <AttentionBadge task={data} />
            {data.risk !== null && <RiskBadge level={data.risk.level} />}
          </>
        }
      />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
        <aside
          aria-label="Zadanie"
          className={`flex flex-col gap-4 lg:sticky lg:top-8 lg:order-1${data.attention?.kind === 'question' ? ' order-2' : ''}`}
        >
          <TaskFactsCard task={data} />
        </aside>
        <div className="flex flex-col gap-4">
          {data.attention?.kind === 'question' && <QuestionCard question={data.attention.question} />}
          {data.attention?.kind === 'blocked' && <BlockedCard block={data.attention.block} />}
          {!(data.attention?.kind === 'blocked' && data.risk === null) && <RiskCard risk={data.risk} />}
          {!(data.attention?.kind === 'blocked' && data.plan === null) && <PlanCard plan={data.plan} />}
          <SpecCard spec={data.spec} />
        </div>
      </div>
    </>
  )
}
