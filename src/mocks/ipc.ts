import { mockIPC } from '@tauri-apps/api/mocks'
import user from '../../e2e/fixtures/user.json'

/** Odpowiedzi komend Rusta w e2e i na zrzutach, po nazwie komendy. Dopisuje je zadanie, które dodaje komendę. */
const responses: Record<string, unknown> = {
  auth_status: { kind: 'signed_in', message: 'Zalogowany' },
  auth_start: { user_code: 'WDJB-MJHT', verification_uri: 'https://github.com/login/device', expires_in: 900 },
  auth_cancel: { kind: 'signed_out', message: 'Niezalogowany' },
}

/** Odpowiedzi API GitHuba po ścieżce żądania `github_request`, z fikstur w e2e/fixtures/. */
const githubResponses: Record<string, unknown> = {
  '/user': user,
}

export function installIpcMock(): void {
  mockIPC((command, args) => {
    if (command === 'github_request') {
      const path = (args as { request: { path: string } }).request.path
      if (path in githubResponses) return { status: 200, body: githubResponses[path] }
      throw new Error(`Brak odpowiedzi testowej dla ${path}`)
    }
    // Oczekiwanie na potwierdzenie w GitHubie nie kończy się: ekran z kodem zostaje widoczny.
    if (command === 'auth_wait') return new Promise(() => undefined)
    if (command in responses) return responses[command]
    throw new Error(`Brak odpowiedzi testowej dla komendy ${command}`)
  })
}
