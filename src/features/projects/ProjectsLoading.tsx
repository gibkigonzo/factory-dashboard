import { Card, CardFooter } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function SkeletonCard() {
  return (
    <Card aria-hidden="true">
      <div className="flex flex-col gap-1 px-(--card-spacing)">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5.5 w-36" />
          <Skeleton className="h-5 w-24 rounded-4xl" />
        </div>
        <Skeleton className="h-4 w-44" />
      </div>
      <div className="grid grid-cols-3 gap-2 px-(--card-spacing)">
        <Skeleton className="h-14 rounded-lg" />
        <Skeleton className="h-14 rounded-lg" />
        <Skeleton className="h-14 rounded-lg" />
      </div>
      <CardFooter className="flex-col items-stretch gap-2">
        <Skeleton className="h-4" />
        <Skeleton className="h-4 w-44" />
      </CardFooter>
    </Card>
  )
}

export function ProjectsLoading() {
  return (
    <section aria-busy="true" aria-label="Projekty" className="grid gap-4 md:grid-cols-2">
      <p role="status" className="sr-only">
        Wczytywanie listy projektów
      </p>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </section>
  )
}
