import { ExternalLink, Inbox } from 'lucide-react'
import { StateCard } from '@/components/StateCard'
import { Button } from '@/components/ui/button'

export function ProjectsEmpty() {
  return (
    <StateCard
      icon={Inbox}
      title="Brak projektów z fabryką"
      description="Projekt pojawi się tutaj, gdy jego repo ma plik factory.yml i workflow taśmy."
    >
      <Button asChild variant="outline" size="touch" className="mt-2">
        <a href="https://github.com/gibkigonzo/factory#readme" target="_blank" rel="noreferrer">
          Jak podłączyć projekt
          <ExternalLink aria-hidden="true" />
        </a>
      </Button>
    </StateCard>
  )
}
