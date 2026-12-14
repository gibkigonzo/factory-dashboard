import type { ReactNode } from 'react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface SectionCardProps {
  title: string
  description?: string
  tone?: 'default' | 'emphasis' | 'destructive'
  /** Spacing of the content: `default` is 16 px, `compact` 12 px. */
  gap?: 'default' | 'compact'
  children: ReactNode
}

/** Szkielet karty sekcji ekranu: nagłówek drugiego poziomu z opcjonalnym opisem i treść z odstępami. */
export function SectionCard({ title, description, tone, gap = 'default', children }: SectionCardProps) {
  return (
    <Card tone={tone}>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description !== undefined && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <div
        data-slot="section-card-content"
        className={
          gap === 'compact' ? 'flex flex-col gap-3 px-(--card-spacing)' : 'flex flex-col gap-4 px-(--card-spacing)'
        }
      >
        {children}
      </div>
    </Card>
  )
}
