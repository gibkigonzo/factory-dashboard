import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  authCancel,
  authStart,
  authStatus,
  authWait,
  toAuthStatus,
  type AuthStatus,
  type LoginCode,
} from './authCommands'

export type LoginState =
  { phase: 'start' } | { phase: 'code'; code: LoginCode } | { phase: 'error'; status: AuthStatus }

export function useLogin() {
  const navigate = useNavigate()
  const [state, setState] = useState<LoginState>({ phase: 'start' })
  // Każde logowanie i anulowanie zwiększa licznik; spóźniony wynik starego logowania jest pomijany.
  const attempt = useRef(0)

  useEffect(() => {
    const current = attempt.current
    authStatus().then(
      (status) => {
        if (attempt.current !== current) return
        if (status.kind === 'session_expired') setState({ phase: 'error', status })
      },
      () => undefined,
    )
  }, [])

  const start = useCallback(async () => {
    const current = ++attempt.current
    try {
      const code = await authStart()
      if (attempt.current !== current) return
      setState({ phase: 'code', code })
      const result = await authWait()
      if (attempt.current !== current) return
      if (result.kind === 'signed_in') void navigate('/', { replace: true })
      else setState({ phase: 'error', status: result })
    } catch (error) {
      if (attempt.current !== current) return
      setState({ phase: 'error', status: toAuthStatus(error) })
    }
  }, [navigate])

  const cancel = useCallback(async () => {
    attempt.current += 1
    setState({ phase: 'start' })
    try {
      await authCancel()
    } catch {
      // Ekran startowy już jest widoczny; anulowanie po stronie Rusta nie ma nic więcej do pokazania.
    }
  }, [])

  return { state, start, cancel }
}
