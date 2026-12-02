import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
  back?: { to: string; label: string }
}

/** Nagłówek ekranu: tytuł, opis, miejsce na akcje i opcjonalny link powrotu nad tytułem. */
export function PageHeader({ title, description, actions, back }: PageHeaderProps) {
  return (
    <>
      {back && (
        <Link to={back.to} className={`${buttonVariants({ variant: 'back', size: 'inline' })} self-start`}>
          <ChevronLeft aria-hidden="true" className="size-4" />
          {back.label}
        </Link>
      )}
      <header className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="font-heading text-2xl/8 font-semibold">{title}</h1>
          {description && <p className="text-base text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex gap-2 pt-1">{actions}</div>}
      </header>
    </>
  )
}
