import { Copy, ExternalLink, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { LoginCode } from './authCommands'

interface LoginCodePanelProps {
  code: LoginCode
  onCancel: () => void
}

const STEPS = ['Skopiuj kod.', 'Otwórz github.com/login/device.', 'Wklej kod i potwierdź dostęp.']

export function LoginCodePanel({ code, onCancel }: LoginCodePanelProps) {
  const minutes = Math.max(1, Math.round(code.expires_in / 60))

  return (
    <>
      <div className="flex flex-col gap-1 lg:px-4">
        <h1 className="font-heading text-2xl leading-8 font-semibold lg:text-base lg:leading-snug lg:font-medium">
          Wpisz kod w GitHubie
        </h1>
        <p className="text-base text-muted-foreground lg:text-sm">Kod wygasa za {minutes} minut.</p>
      </div>
      <div className="flex flex-1 flex-col gap-4 lg:flex-none lg:px-4">
        <div
          aria-label="Kod urządzenia"
          className="flex h-16 items-center justify-center rounded-lg bg-muted text-2xl font-semibold tracking-[0.16em] select-all"
        >
          {code.user_code}
        </div>
        <ol className="flex list-none flex-col gap-2 p-0 text-base lg:text-sm [counter-reset:step]">
          {STEPS.map((step) => (
            <li
              key={step}
              className="flex items-center gap-2 [counter-increment:step] before:size-5 before:flex-none before:rounded-full before:bg-secondary before:text-center before:text-xs before:leading-5 before:font-medium before:text-secondary-foreground before:content-[counter(step)]"
            >
              {step}
            </li>
          ))}
        </ol>
        <div role="status" className="flex items-center gap-2 text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 flex-none motion-safe:animate-spin" />
          Czekam na potwierdzenie w GitHubie
        </div>
      </div>
      <div className="mt-auto flex flex-col gap-2 lg:m-0 lg:flex-row lg:items-center lg:justify-between lg:border-t lg:bg-muted/50 lg:p-4">
        <div className="contents lg:flex lg:gap-2">
          <Button asChild size="touch" className="lg:order-1">
            <a href="https://github.com/login/device" target="_blank" rel="noreferrer">
              Otwórz GitHuba
              <ExternalLink aria-hidden="true" />
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="touch"
            onClick={() => void navigator.clipboard.writeText(code.user_code)}
          >
            <Copy aria-hidden="true" />
            Skopiuj kod
          </Button>
        </div>
        <Button type="button" variant="ghost" size="touch" className="lg:-order-1" onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </>
  )
}
