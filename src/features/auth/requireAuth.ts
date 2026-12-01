import { redirect } from 'react-router'
import { authStatus } from './authCommands'

/** Loader tras chronionych: bez zalogowania przekierowuje na ekran logowania. */
export async function requireAuth(): Promise<null> {
  const signedIn = await authStatus().then(
    (status) => status.kind === 'signed_in',
    () => false,
  )
  if (!signedIn) throw redirect('/login')
  return null
}
