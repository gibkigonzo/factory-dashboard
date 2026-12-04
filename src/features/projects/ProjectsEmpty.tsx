import { ExternalLink, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'

export function ProjectsEmpty() {
  return (
    <Card className="items-center gap-3 px-6 py-10 text-center lg:w-full lg:max-w-lg lg:self-center">
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
        <Inbox aria-hidden="true" className="size-5" />
      </div>
      <CardTitle>
        <h2>Brak projektów z fabryką</h2>
      </CardTitle>
      <p className="max-w-88 text-muted-foreground">
        Projekt pojawi się tutaj, gdy jego repo ma plik factory.yml i workflow taśmy.
      </p>
      <Button asChild variant="outline" className="mt-2">
        <a href="https://github.com/gibkigonzo/factory#readme" target="_blank" rel="noreferrer">
          Jak podłączyć projekt
          <ExternalLink aria-hidden="true" />
        </a>
      </Button>
    </Card>
  )
}
