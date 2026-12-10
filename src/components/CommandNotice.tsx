import { cn } from '@/lib/utils'

const SENT_TEXT = 'Wysłano. Taśma odpowie za kilka minut.'
const ERROR_TEXT = 'Nie udało się wysłać. Spróbuj ponownie.'

/** Status line after sending a command to the factory: confirmation or error. */
export function CommandNotice({ kind, className }: { kind: 'sent' | 'error'; className?: string }) {
  return kind === 'sent' ? (
    <p role="status" className={cn('text-sm text-muted-foreground', className)}>
      {SENT_TEXT}
    </p>
  ) : (
    <p role="alert" className={cn('text-sm text-destructive', className)}>
      {ERROR_TEXT}
    </p>
  )
}
