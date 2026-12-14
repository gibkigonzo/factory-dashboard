import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthStatus } from './authCommands'
import { LoginPage } from './LoginPage'

const CODE = { user_code: 'WDJB-MJHT', verification_uri: 'https://github.com/login/device', expires_in: 900 }
const SIGNED_OUT: AuthStatus = { kind: 'signed_out', message: 'Niezalogowany' }

interface Handlers {
  status?: AuthStatus
  wait?: () => Promise<AuthStatus>
  start?: () => unknown
}

function setup(handlers: Handlers = {}) {
  const calls: string[] = []
  mockIPC((command) => {
    calls.push(command)
    if (command === 'auth_status') return handlers.status ?? SIGNED_OUT
    if (command === 'auth_start') return handlers.start ? handlers.start() : CODE
    if (command === 'auth_wait') return handlers.wait ? handlers.wait() : new Promise(() => undefined)
    if (command === 'auth_cancel') return SIGNED_OUT
    throw new Error(`unexpected command ${command}`)
  })
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      { path: '/', element: <h1>Projekty</h1> },
    ],
    { initialEntries: ['/login'] },
  )
  render(<RouterProvider router={router} />)
  return { calls, router }
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('start shows the login button and the code screen shows the code, the Open GitHub link and the Copy and Cancel buttons', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' }))

    expect(await screen.findByLabelText('Kod urządzenia')).toBeTruthy()
    expect(screen.getByText('WDJB-MJHT')).toBeTruthy()
    expect(screen.getByText('Kod wygasa za 15 minut.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Skopiuj kod' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Anuluj' })).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Otwórz GitHuba' })
    expect(link.getAttribute('href')).toBe('https://github.com/login/device')
  })

  it('copy code writes the user code to the clipboard', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' }))
    await screen.findByLabelText('Kod urządzenia')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    await user.click(screen.getByRole('button', { name: 'Skopiuj kod' }))

    expect(writeText).toHaveBeenCalledWith('WDJB-MJHT')
  })

  it('cancel calls auth_cancel and returns to the start screen', async () => {
    const user = userEvent.setup()
    const { calls } = setup()
    await user.click(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' }))
    await user.click(await screen.findByRole('button', { name: 'Anuluj' }))

    expect(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' })).toBeTruthy()
    expect(calls).toContain('auth_cancel')
  })

  it('signed in after auth_wait navigates to the projects list', async () => {
    const user = userEvent.setup()
    const { router } = setup({ wait: () => Promise.resolve({ kind: 'signed_in', message: 'Zalogowany' }) })
    await user.click(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByRole('heading', { name: 'Projekty' })).toBeTruthy()
  })

  const errorCases: [string, AuthStatus][] = [
    ['expired', { kind: 'expired', message: 'Kod wygasł' }],
    ['denied', { kind: 'denied', message: 'Logowanie anulowane' }],
    ['offline', { kind: 'offline', message: 'Brak połączenia z GitHubem' }],
  ]

  it.each(errorCases)('error states show their message and a retry button (%s)', async (_name, status) => {
    const user = userEvent.setup()
    const { calls } = setup({ wait: () => Promise.resolve(status) })
    await user.click(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' }))

    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(status.message)
    const startsBefore = calls.filter((c) => c === 'auth_start').length
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    await waitFor(() => expect(calls.filter((c) => c === 'auth_start').length).toBe(startsBefore + 1))
  })

  it('error states show their message and a retry button (session_expired)', async () => {
    const user = userEvent.setup()
    const { calls } = setup({ status: { kind: 'session_expired', message: 'Sesja wygasła. Zaloguj się ponownie' } })

    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Sesja wygasła. Zaloguj się ponownie')
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByLabelText('Kod urządzenia')).toBeTruthy()
    expect(calls).toContain('auth_start')
  })

  it('error states show their message and a retry button (offline on start)', async () => {
    const user = userEvent.setup()
    setup({ start: () => Promise.reject({ kind: 'offline', message: 'Brak połączenia z GitHubem' }) })
    await user.click(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' }))

    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Brak połączenia z GitHubem')
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeTruthy()
  })

  it("start, error and code screens each have exactly one level-1 heading with today's text", async () => {
    const user = userEvent.setup()
    setup({ wait: () => Promise.resolve({ kind: 'expired', message: 'Kod wygasł' }) })

    expect((await screen.findAllByRole('heading', { level: 1 })).map((h) => h.textContent)).toEqual(['Zaloguj się'])
    expect(screen.getByText('Dostaniesz kod, który wpiszesz na stronie GitHuba.')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Zaloguj się przez GitHuba' }))
    await screen.findByText('Zaloguj się jeszcze raz, żeby dalej korzystać z aplikacji.')
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['Kod wygasł'])
  })

  it('code screen has one level-1 heading with its text', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Zaloguj się przez GitHuba' }))

    expect((await screen.findAllByRole('heading', { level: 1 })).map((h) => h.textContent)).toEqual([
      'Wpisz kod w GitHubie',
    ])
    expect(screen.getByText('Kod wygasa za 15 minut.')).toBeTruthy()
  })

  it('start and code screen headings share the same classes', async () => {
    const user = userEvent.setup()
    setup()
    const startClass = (await screen.findByRole('heading', { level: 1 })).getAttribute('class')
    await user.click(screen.getByRole('button', { name: 'Zaloguj się przez GitHuba' }))
    await screen.findByLabelText('Kod urządzenia')

    expect(screen.getByRole('heading', { level: 1 }).getAttribute('class')).toBe(startClass)
  })
})
