import { RefreshCw, TriangleAlert, WifiOff } from 'lucide-react'
import { StateCard } from '@/components/StateCard'
import { Button } from '@/components/ui/button'

interface ProjectsErrorProps {
  network: boolean
  onRetry: () => void
}

export function ProjectsError({ network, onRetry }: ProjectsErrorProps) {
  return (
    <StateCard
      role="alert"
      tone="destructive"
      icon={network ? WifiOff : TriangleAlert}
      title={network ? 'Brak połączenia z GitHubem' : 'Nie udało się wczytać projektów'}
      description={
        network
          ? 'Sprawdź połączenie z internetem. Gdy wróci, aplikacja odświeży projekty sama.'
          : 'GitHub odpowiedział błędem. Spróbuj ponownie za chwilę.'
      }
    >
      <Button type="button" size="touch" className="mt-2" onClick={onRetry}>
        <RefreshCw aria-hidden="true" />
        Spróbuj ponownie
      </Button>
    </StateCard>
  )
}
