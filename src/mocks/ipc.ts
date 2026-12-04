import { mockIPC } from '@tauri-apps/api/mocks'
import user from '../../e2e/fixtures/user.json'
import { projectResponses } from './fixtures'

/** Odpowiedzi komend Rusta w e2e i na zrzutach, po nazwie komendy. Dopisuje je zadanie, które dodaje komendę. */
const responses: Record<string, unknown> = {
  auth_status: { kind: 'signed_in', message: 'Zalogowany' },
  auth_start: { user_code: 'WDJB-MJHT', verification_uri: 'https://github.com/login/device', expires_in: 900 },
  auth_cancel: { kind: 'signed_out', message: 'Niezalogowany' },
}

/** Odpowiedzi API GitHuba po ścieżce żądania `github_request`, z fikstur w e2e/fixtures/. */
const githubResponses: Record<string, unknown> = {
  '/user': user,
  ...projectResponses,
}

/** Klucz w localStorage: `empty`, `loading` albo `network-error` zmienia odpowiedź na listę projektów. */
const PROJECTS_KEY = 'mock:projects'

/** Klucz w localStorage: wartość `signed_out` daje odpowiedź „niezalogowany” na `auth_status` (ustawia ją test e2e). */
const AUTH_STATUS_KEY = 'mock:auth_status'

export function installIpcMock(): void {
  mockIPC((command, args) => {
    if (command === 'github_request') {
      const path = (args as { request: { path: string } }).request.path
      if (path === '/user/repos') {
        const scenario = localStorage.getItem(PROJECTS_KEY)
        if (scenario === 'empty') return { status: 200, body: [] }
        if (scenario === 'loading') return new Promise(() => undefined)
        if (scenario === 'network-error') {
          return Promise.reject({ kind: 'network', message: 'Nie udało się połączyć z GitHubem' })
        }
      }
      if (path in githubResponses) return { status: 200, body: githubResponses[path] }
      // Jak Rust: ścieżka bez odpowiedzi to 404, np. brak gałęzi dziennika.
      return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
    }
    // Oczekiwanie na potwierdzenie w GitHubie nie kończy się: ekran z kodem zostaje widoczny.
    if (command === 'auth_wait') return new Promise(() => undefined)
    if (command === 'auth_status' && localStorage.getItem(AUTH_STATUS_KEY) === 'signed_out') {
      return { kind: 'signed_out', message: 'Niezalogowany' }
    }
    if (command in responses) return responses[command]
    throw new Error(`Brak odpowiedzi testowej dla komendy ${command}`)
  })
}
