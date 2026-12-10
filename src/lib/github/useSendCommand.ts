import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { githubRequest } from './request'

export type SendableCommand = '/change' | '/reject' | '/plan'

interface SendVariables {
  body: string
  /** `dataUpdatedAt` of the task query at the moment of sending. */
  at: number
}

/**
 * Sends a factory command as a comment in issue or PR `target` of `repo`.
 * `sent` stays true until the task query refreshes (`dataUpdatedAt` changes).
 */
export function useSendCommand(repo: string, target: number, dataUpdatedAt: number) {
  const [sentAt, setSentAt] = useState<number | null>(null)
  const mutation = useMutation({
    mutationFn: ({ body }: SendVariables) =>
      githubRequest({ method: 'POST', path: `/repos/${repo}/issues/${target}/comments`, body: { body } }),
    onSuccess: (_data, { at }) => setSentAt(at),
    networkMode: 'always',
  })
  const { mutateAsync, reset } = mutation

  /** Resolves `true` when the comment was posted, `false` on an error (see `error`). */
  async function send(command: SendableCommand, text?: string): Promise<boolean> {
    const body = text === undefined ? command : `${command} ${text.trim()}`
    reset()
    try {
      await mutateAsync({ body, at: dataUpdatedAt })
      return true
    } catch {
      return false
    }
  }

  return { send, pending: mutation.isPending, error: mutation.isError, sent: sentAt === dataUpdatedAt }
}
