import { mockIPC } from '@tauri-apps/api/mocks'

/** Odpowiedzi komend Rusta w e2e i na zrzutach, po nazwie komendy. Dopisuje je zadanie, które dodaje komendę. */
const responses: Record<string, unknown> = {
  auth_status: { kind: 'signed_in', message: 'Zalogowany' },
  auth_start: { user_code: 'WDJB-MJHT', verification_uri: 'https://github.com/login/device', expires_in: 900 },
  auth_cancel: { kind: 'signed_out', message: 'Niezalogowany' },
}

export function installIpcMock(): void {
  mockIPC((command) => {
    // Oczekiwanie na potwierdzenie w GitHubie nie kończy się: ekran z kodem zostaje widoczny.
    if (command === 'auth_wait') return new Promise(() => undefined)
    if (command in responses) return responses[command]
    throw new Error(`Brak odpowiedzi testowej dla komendy ${command}`)
  })
}
