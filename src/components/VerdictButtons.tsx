import { Pencil, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

interface VerdictButtonsProps {
  /** Show „Poproś o zmianę”. */
  change: boolean
  /** Show „Odrzuć”. */
  reject: boolean
  /** Resolves `true` when the command was sent. */
  onSend: (command: '/change' | '/reject', text?: string) => Promise<boolean>
  pending: boolean
  sent: boolean
  error: boolean
}

const ERROR_TEXT = 'Nie udało się wysłać. Spróbuj ponownie.'

/** Owner's verdict on a task PR: ask for a change (with a note) or reject (after confirmation). */
export function VerdictButtons({ change, reject, onSend, pending, sent, error }: VerdictButtonsProps) {
  const [changeOpen, setChangeOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [text, setText] = useState('')
  const fieldId = useId()
  const emptyText = text.trim() === ''
  const alert = error ? (
    <p role="alert" className="text-sm text-destructive">
      {ERROR_TEXT}
    </p>
  ) : null

  async function sendChange() {
    if (emptyText || pending) return
    if (await onSend('/change', text)) {
      setChangeOpen(false)
      setText('')
    }
  }

  async function sendReject() {
    if (pending) return
    if (await onSend('/reject')) setRejectOpen(false)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2">
        {change && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={sent}
            onClick={() => setChangeOpen(true)}
          >
            <Pencil aria-hidden="true" />
            Poproś o zmianę
          </Button>
        )}
        {reject && (
          <Button
            type="button"
            variant="destructive"
            className="w-full"
            disabled={sent}
            onClick={() => setRejectOpen(true)}
          >
            <X aria-hidden="true" />
            Odrzuć
          </Button>
        )}
      </div>
      {sent && (
        <p role="status" className="text-sm text-muted-foreground">
          Wysłano. Taśma odpowie za kilka minut.
        </p>
      )}
      {!changeOpen && !rejectOpen && alert}

      <Dialog open={changeOpen} onOpenChange={setChangeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Poproś o zmianę</DialogTitle>
            <DialogDescription>Uwaga trafi do PR jako komenda /change.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <label htmlFor={fieldId} className="text-sm font-medium">
              Uwagi do zmiany
            </label>
            <Textarea id={fieldId} value={text} onChange={(event) => setText(event.target.value)} />
            {alert}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setChangeOpen(false)}>
              Anuluj
            </Button>
            <Button type="button" disabled={emptyText || pending} onClick={() => void sendChange()}>
              Wyślij
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Odrzucić zadanie?</DialogTitle>
            <DialogDescription>Taśma przestanie pracować nad tym zadaniem.</DialogDescription>
          </DialogHeader>
          {alert}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRejectOpen(false)}>
              Anuluj
            </Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={() => void sendReject()}>
              Odrzuć
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
