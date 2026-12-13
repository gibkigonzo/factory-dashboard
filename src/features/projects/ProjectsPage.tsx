import { RefreshCw } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { isGithubError } from '@/lib/github/request'
import { useFactoryProjects } from '@/lib/github/useFactoryProjects'
import { relativeTime } from '@/lib/relativeTime'
import { projectsCount } from './format'
import { ProjectCard } from './ProjectCard'
import { ProjectsEmpty } from './ProjectsEmpty'
import { ProjectsError } from './ProjectsError'
import { ProjectsLoading } from './ProjectsLoading'

export function ProjectsPage() {
  const query = useFactoryProjects()
  const { data, isPending, isError, error, dataUpdatedAt } = query

  let description = 'Wczytuję projekty…'
  if (data) {
    description =
      data.length === 0
        ? `${projectsCount(0)} z fabryką`
        : `${projectsCount(data.length)} z fabryką · odświeżono ${relativeTime(dataUpdatedAt)}`
  } else if (isError) description = 'Nie udało się wczytać projektów'

  const network = isGithubError(error) && error.kind === 'network'

  return (
    <>
      <PageHeader
        title="Projekty"
        description={description}
        actions={
          <Button
            type="button"
            variant="outline"
            size="icon-label"
            aria-label="Odśwież"
            disabled={isPending}
            onClick={() => void query.refetch()}
          >
            <RefreshCw aria-hidden="true" />
            <span className="hidden lg:inline">Odśwież</span>
          </Button>
        }
      />
      {isPending && <ProjectsLoading />}
      {isError && !data && <ProjectsError network={network} onRetry={() => void query.refetch()} />}
      {data && data.length === 0 && <ProjectsEmpty />}
      {data && data.length > 0 && (
        <section aria-label="Projekty" className="grid gap-4 md:grid-cols-2">
          {data.map((card) => (
            <ProjectCard key={card.repo} card={card} />
          ))}
        </section>
      )}
    </>
  )
}
