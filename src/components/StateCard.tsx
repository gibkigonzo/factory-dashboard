import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, CardTitle } from '@/components/ui/card'
import { cn } from 'cn'

interface StateCardProps {
  icon: LucideIcon
  title: string
  description: string
  tone?: 'default' | 'destructive'
  role?: 'alert'
  children?: ReactNode
}

/** Wyśrodkowana karta stanu ekranu: pusta lista, błąd. */
export function StateCard({ icon: Icon, title, description, tone = 'default', role, children }: StateCardProps) {
  return (
    <Card role={role} className="items-center gap-3 px-6 py-10 text-center lg:w-full lg:max-w-lg lg:self-center">
      <div
        className={cn(
          'flex size-10 items-center justify-center rounded-lg',
          tone === 'destructive' ? 'bg-destructive/10 text-destructive' : 'bg-muted',
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
      </div>
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
      <p className="max-w-88 text-muted-foreground">{description}</p>
      {children}
    </Card>
  )
}
