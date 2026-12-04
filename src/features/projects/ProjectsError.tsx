import { RefreshCw, TriangleAlert, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'

interface ProjectsErrorProps {
  network: boolean
  onRetry: () => void
}

export function ProjectsError({ network, onRetry }: ProjectsErrorProps) {
  const Icon = network ? WifiOff : TriangleAlert
  return (
    <Card role="alert" className="items-center gap-3 px-6 py-10 text-center lg:w-full lg:max-w-lg lg:self-center">
      <div className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <Icon aria-hidden="true" className="size-5" />
      </div>
      <CardTitle>
        <h2>{network ? 'Brak połączenia z GitHubem' : 'Nie udało się wczytać projektów'}</h2>
      </CardTitle>
      <p className="max-w-88 text-muted-foreground">
        {network
          ? 'Sprawdź połączenie z internetem. Gdy wróci, aplikacja odświeży projekty sama.'
          : 'GitHub odpowiedział błędem. Spróbuj ponownie za chwilę.'}
      </p>
      <Button type="button" className="mt-2" onClick={onRetry}>
        <RefreshCw aria-hidden="true" />
        Spróbuj ponownie
      </Button>
    </Card>
  )
}
