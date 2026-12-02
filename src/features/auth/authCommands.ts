import { invoke } from '@tauri-apps/api/core'

export type AuthStatusKind =
  'signed_out' | 'signed_in' | 'expired' | 'denied' | 'offline' | 'session_expired' | 'failed'

export interface AuthStatus {
  kind: AuthStatusKind
  message: string
}

export interface LoginCode {
  user_code: string
  verification_uri: string
  expires_in: number
}

export function authStart(): Promise<LoginCode> {
  return invoke<LoginCode>('auth_start')
}

export function authWait(): Promise<AuthStatus> {
  return invoke<AuthStatus>('auth_wait')
}

export function authCancel(): Promise<AuthStatus> {
  return invoke<AuthStatus>('auth_cancel')
}

export function authStatus(): Promise<AuthStatus> {
  return invoke<AuthStatus>('auth_status')
}

/** Odrzucenie komendy niesie AuthStatus; inny błąd traktujemy jak nieudane logowanie. */
export function toAuthStatus(error: unknown): AuthStatus {
  if (typeof error === 'object' && error !== null && 'kind' in error && 'message' in error) {
    return error as AuthStatus
  }
  return { kind: 'failed', message: 'Logowanie nie powiodło się' }
}
