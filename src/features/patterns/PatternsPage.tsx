import { Inbox, RefreshCw, TriangleAlert } from 'lucide-react'
import { LineBadge } from '@/components/LineBadge'
import { RiskBadge } from '@/components/RiskBadge'
import { PageHeader } from '@/components/PageHeader'
import { SectionCard } from '@/components/SectionCard'
import { StateCard } from '@/components/StateCard'
import { VerdictButtons } from '@/components/VerdictButtons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'

/** Przykład każdego wspólnego elementu z wariantami. Nowy element albo wariant dopisujesz tutaj. */
export function PatternsPage() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 p-4 lg:p-8">
      <h1 className="text-2xl font-semibold">Wzorce</h1>

      <section className="flex flex-col gap-3" data-pattern="button">
        <h2 className="text-lg font-medium">Button</h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button">Domyślny</Button>
          <Button type="button" variant="secondary">
            Drugorzędny
          </Button>
          <Button type="button" variant="outline">
            Obrys
          </Button>
          <Button type="button" variant="ghost">
            Duch
          </Button>
          <Button type="button" variant="destructive">
            Usuń
          </Button>
          <Button type="button" variant="link">
            Link
          </Button>
          <Button type="button" hitArea="none">
            Bez powiększonego obszaru dotyku
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3" data-pattern="page-header">
        <h2 className="text-lg font-medium">PageHeader</h2>
        <div className="flex flex-col gap-4">
          <PageHeader title="Tytuł ekranu" description="Opis ekranu pod tytułem." />
          <PageHeader
            title="Z akcją"
            description="Akcje stoją po prawej stronie tytułu."
            actions={
              <Button type="button" variant="outline">
                <RefreshCw aria-hidden="true" />
                Odśwież
              </Button>
            }
          />
          <PageHeader
            title="Z linkiem powrotu"
            description="Link powrotu stoi nad tytułem."
            back={{ to: '/', label: 'Projekty' }}
          />
        </div>
      </section>

      <section className="flex flex-col gap-3" data-pattern="line-badge">
        <h2 className="text-lg font-medium">LineBadge</h2>
        <div className="flex flex-wrap gap-2">
          <LineBadge line={{ kind: 'running' }} />
          <LineBadge line={{ kind: 'limit', until: '14:30' }} />
          <LineBadge line={{ kind: 'stopped', reason: 'przegląd kosztów' }} />
        </div>
        <PageHeader
          title="Z stanem taśmy"
          description="Stan stoi pod opisem."
          status={<LineBadge line={{ kind: 'running' }} />}
        />
      </section>

      <section className="flex flex-col gap-3" data-pattern="risk-badge">
        <h2 className="text-lg font-medium">RiskBadge</h2>
        <div className="flex flex-wrap gap-2">
          <RiskBadge level="High" />
          <RiskBadge level="Low" />
        </div>
      </section>

      <section className="flex flex-col gap-3" data-pattern="verdict-buttons">
        <h2 className="text-lg font-medium">VerdictButtons</h2>
        <VerdictButtons change reject onSend={() => Promise.resolve(true)} pending={false} sent={false} error={false} />
        <VerdictButtons change reject onSend={() => Promise.resolve(true)} pending={false} sent error={false} />
      </section>

      <section className="flex flex-col gap-3" data-pattern="state-card">
        <h2 className="text-lg font-medium">StateCard</h2>
        <div className="flex flex-col gap-4">
          <StateCard icon={Inbox} title="Stan pusty" description="Opis stanu pustego pod tytułem." />
          <StateCard icon={TriangleAlert} tone="destructive" title="Stan błędu" description="Opis błędu pod tytułem.">
            <Button type="button">Spróbuj ponownie</Button>
          </StateCard>
        </div>
      </section>

      <section className="flex flex-col gap-3" data-pattern="card">
        <h2 className="text-lg font-medium">Card</h2>
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Domyślna</CardTitle>
            </CardHeader>
          </Card>
          <Card tone="emphasis">
            <CardHeader>
              <CardTitle>Obrys wyróżniony (tone=emphasis)</CardTitle>
            </CardHeader>
          </Card>
          <Card tone="destructive">
            <CardHeader>
              <CardTitle>Obrys błędu (tone=destructive)</CardTitle>
            </CardHeader>
          </Card>
        </div>
      </section>

      <section className="flex flex-col gap-3" data-pattern="section-card">
        <h2 className="text-lg font-medium">SectionCard</h2>
        <div className="flex flex-col gap-4">
          <SectionCard title="Domyślna">
            <p>Treść karty sekcji.</p>
          </SectionCard>
          <SectionCard title="Z opisem" description="Opis pod nagłówkiem.">
            <p>Treść karty sekcji.</p>
          </SectionCard>
          <SectionCard title="Obrys błędu (tone=destructive)" tone="destructive">
            <p>Treść karty sekcji.</p>
          </SectionCard>
        </div>
      </section>

      <section className="flex flex-col gap-3" data-pattern="badge">
        <h2 className="text-lg font-medium">Badge</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>Domyślna</Badge>
          <Badge variant="secondary">Drugorzędna</Badge>
          <Badge variant="outline">Obrys</Badge>
          <Badge variant="destructive">Błąd</Badge>
        </div>
      </section>
    </main>
  )
}
