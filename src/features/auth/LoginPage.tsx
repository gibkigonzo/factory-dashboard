import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LoginCodePanel } from './LoginCodePanel'
import { useLogin } from './useLogin'

const NOTE = 'Token zostaje w systemowym pęku kluczy.'

export function LoginPage() {
  const { state, start, cancel } = useLogin()
  const isCode = state.phase === 'code'

  return (
    <div className="flex min-h-screen flex-col text-sm lg:flex-row">
      <aside className="flex flex-col px-4 pt-4 lg:w-120 lg:flex-none lg:justify-between lg:gap-8 lg:border-r lg:border-sidebar-border lg:bg-sidebar lg:p-8 lg:text-sidebar-foreground">
        <div className="flex h-11 items-center font-heading font-semibold lg:h-auto">Factory Dashboard</div>
        <div className="hidden max-w-90 flex-col gap-2 lg:flex">
          <p className="font-heading text-2xl leading-8 font-semibold">
            Tablica taśmy, decyzje i koszty wszystkich projektów
          </p>
          <p className="text-base text-muted-foreground">Stan jest w GitHubie. Aplikacja tylko go odpytuje.</p>
        </div>
        <p className="hidden text-muted-foreground lg:block">{NOTE}</p>
      </aside>

      <main className="flex flex-1 flex-col px-4 pb-8 lg:items-center lg:justify-center lg:p-8">
        <section
          className={cn(
            'flex flex-1 flex-col gap-4 lg:w-full lg:max-w-96 lg:flex-none lg:overflow-hidden lg:rounded-xl lg:bg-card lg:pt-4 lg:text-card-foreground lg:ring-1 lg:ring-foreground/10',
            isCode ? 'pt-8' : 'lg:pb-4',
          )}
        >
          {state.phase === 'code' ? (
            <LoginCodePanel code={state.code} onCancel={() => void cancel()} />
          ) : (
            <>
              <div className="flex flex-1 flex-col justify-center gap-2 lg:flex-none lg:gap-1 lg:px-4">
                <h1 className="font-heading text-2xl leading-8 font-semibold lg:text-base lg:leading-snug lg:font-medium">
                  {state.phase === 'error' ? state.status.message : 'Zaloguj się'}
                </h1>
                <p className="text-base text-muted-foreground lg:text-sm">
                  {state.phase === 'error'
                    ? 'Zaloguj się jeszcze raz, żeby dalej korzystać z aplikacji.'
                    : 'Dostaniesz kod, który wpiszesz na stronie GitHuba.'}
                </p>
              </div>
              <div className="flex flex-col gap-4 lg:px-4">
                <Button type="button" size="touch" onClick={() => void start()}>
                  {state.phase === 'error' ? 'Spróbuj ponownie' : 'Zaloguj się przez GitHuba'}
                </Button>
                <p className="text-center text-xs text-muted-foreground lg:hidden">{NOTE}</p>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
