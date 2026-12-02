import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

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
        <Link
          to={back.to}
          className="relative inline-flex items-center gap-1 self-start font-medium text-muted-foreground outline-none after:absolute after:-inset-1.5 after:content-[''] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 lg:after:hidden"
        >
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
