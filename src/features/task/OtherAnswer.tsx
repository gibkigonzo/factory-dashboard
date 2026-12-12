import { Pencil } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface OtherAnswerProps {
  /** Resolves `true` when the answer was sent. */
  onSend: (text: string) => Promise<boolean>
  disabled: boolean
}

/** „Inna odpowiedź”: a ghost button that opens a field for a free-text answer. */
export function OtherAnswer({ onSend, disabled }: OtherAnswerProps) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const fieldId = useId()
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open) field.current?.focus()
  }, [open])

  async function send() {
    if (text.trim() === '' || disabled) return
    if (await onSend(text)) {
      setOpen(false)
      setText('')
    }
  }

  if (!open) {
    return (
      <div className="flex justify-center px-(--card-spacing)">
        <Button type="button" variant="ghost" disabled={disabled} onClick={() => setOpen(true)}>
          <Pencil aria-hidden="true" />
          Inna odpowiedź
        </Button>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2 px-(--card-spacing)">
      <label htmlFor={fieldId} className="text-sm font-medium">
        Twoja odpowiedź
      </label>
      <Textarea ref={field} id={fieldId} value={text} onChange={(event) => setText(event.target.value)} />
      <Button type="button" disabled={disabled || text.trim() === ''} onClick={() => void send()}>
        Wyślij
      </Button>
    </div>
  )
}
