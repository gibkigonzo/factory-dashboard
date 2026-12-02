import { FolderKanban } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useViewer } from '@/lib/github/useViewer'

const NAV_ITEMS = [{ to: '/', label: 'Projekty', icon: FolderKanban }]

const focusRing = 'outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

/** Szkielet ekranów po zalogowaniu: boczny panel od lg, dolny pasek na telefonie, treść ekranu w `Outlet`. */
export function AppShell() {
  const viewer = useViewer()
  const login = viewer.data?.login

  return (
    <div className="flex min-h-screen flex-col text-sm lg:flex-row">
      <aside className="sticky top-0 hidden h-screen w-64 flex-none flex-col gap-6 border-r border-sidebar-border bg-sidebar px-3 py-4 text-sidebar-foreground lg:flex">
        <div className="p-2 font-heading font-semibold">Factory Dashboard</div>
        <nav aria-label="Główna" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={`flex h-8 items-center gap-2 rounded-md px-2 font-medium hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-[current=page]:bg-sidebar-primary aria-[current=page]:text-sidebar-primary-foreground ${focusRing}`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2 p-2">
          <Avatar aria-hidden="true">
            <AvatarFallback className="text-xs font-medium text-foreground">
              {login ? login.charAt(0).toUpperCase() : ''}
            </AvatarFallback>
          </Avatar>
          <div>
            <div>{login}</div>
            <div className="text-muted-foreground">Zalogowano przez GitHuba</div>
          </div>
        </div>
      </aside>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4 lg:gap-8 lg:p-8">
        <Outlet />
      </main>
      <nav
        aria-label="Główna"
        className="sticky bottom-0 grid auto-cols-fr grid-flow-col border-t border-border bg-background lg:hidden"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground aria-[current=page]:text-foreground ${focusRing}`}
          >
            <Icon aria-hidden="true" className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
