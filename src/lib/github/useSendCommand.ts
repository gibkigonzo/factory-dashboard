import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { githubRequest } from './request'

export type SendableCommand = '/change' | '/reject' | '/plan' | '/approve'

type SendVariables = { at: number } & ({ body: string } | { labels: string[] })
// `at` is the `dataUpdatedAt` of the task query at the moment of sending.

/**
 * Sends a factory command as a comment in issue or PR `target` of `repo`.
 * `sent` stays true until the task query refreshes (`dataUpdatedAt` changes).
 */
export function useSendCommand(repo: string, target: number, dataUpdatedAt: number) {
  const [sentAt, setSentAt] = useState<number | null>(null)
  const mutation = useMutation({
    mutationFn: (variables: SendVariables) =>
      'labels' in variables
        ? githubRequest({
            method: 'POST',
            path: `/repos/${repo}/issues/${target}/labels`,
            body: { labels: variables.labels },
          })
        : githubRequest({
            method: 'POST',
            path: `/repos/${repo}/issues/${target}/comments`,
            body: { body: variables.body },
          }),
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

  /** Resumes a blocked task by adding the `ready` label; resolves like `send`. */
  async function resume(): Promise<boolean> {
    reset()
    try {
      await mutateAsync({ labels: ['ready'], at: dataUpdatedAt })
      return true
    } catch {
      return false
    }
  }

  return { send, resume, pending: mutation.isPending, error: mutation.isError, sent: sentAt === dataUpdatedAt }
}
