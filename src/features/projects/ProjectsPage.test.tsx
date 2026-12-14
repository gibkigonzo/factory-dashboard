import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createQueryWrapper, createTestQueryClient } from '../../__tests__/queryClient'
import { projectResponses } from '../../mocks/fixtures'
import { ProjectsPage } from './ProjectsPage'

let reposCalls = 0

function mockGithub(options: { reposError?: () => unknown; repos?: unknown[] } = {}) {
  reposCalls = 0
  mockIPC((command, args) => {
    if (command !== 'github_request') throw new Error(`unexpected command ${command}`)
    const path = (args as { request: { path: string } }).request.path
    if (path === '/user/repos') {
      reposCalls++
      const error = options.reposError?.()
      if (error !== undefined) return Promise.reject(error)
      if (options.repos) return { status: 200, body: options.repos }
    }
    if (path in projectResponses) return { status: 200, body: projectResponses[path] }
    return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
  })
}

function renderPage() {
  const client = createTestQueryClient()
  render(
    <MemoryRouter>
      <ProjectsPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper(client) },
  )
  return client
}

describe('ProjectsPage', () => {
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('shows the heading and the project cards', async () => {
    mockGithub()
    renderPage()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Projekty')
    expect(await screen.findByRole('link', { name: 'alpha' })).toBeTruthy()
    expect(screen.queryByText(/Bramka 1/)).toBeNull()
  })

  it('does not show an archived repo', async () => {
    mockGithub()
    renderPage()
    expect(await screen.findByRole('link', { name: 'alpha' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'zeta' })).toBeNull()
  })

  it('shows loading state while fetching', () => {
    mockIPC(() => new Promise(() => undefined))
    renderPage()
    expect(screen.getByText('Wczytuję projekty…')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Odśwież' }).hasAttribute('disabled')).toBe(true)
  })

  it('shows the empty state', async () => {
    mockGithub({ repos: [] })
    renderPage()
    expect(await screen.findByText('Brak projektów z fabryką')).toBeTruthy()
  })

  it('network error shows retry', async () => {
    mockGithub({ reposError: () => ({ kind: 'network', message: 'Nie udało się połączyć z GitHubem' }) })
    renderPage()
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Brak połączenia z GitHubem')
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'alpha' })).toBeNull()
  })

  it('shows the network error when the browser reports offline', async () => {
    const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false)
    try {
      mockGithub({ reposError: () => ({ kind: 'network', message: 'x' }) })
      renderPage()
      expect((await screen.findByRole('alert')).textContent).toContain('Brak połączenia z GitHubem')
    } finally {
      online.mockRestore()
    }
  })

  it('shows another title for an error other than network', async () => {
    mockGithub({ reposError: () => ({ kind: 'http', message: 'Brak dostępu', status: 403 }) })
    renderPage()
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Nie udało się wczytać projektów')
    expect(alert.textContent).not.toContain('Brak połączenia z GitHubem')
  })

  it('failed background refresh keeps the list without the error card', async () => {
    let fail = false
    mockGithub({ reposError: () => (fail ? { kind: 'network', message: 'x' } : undefined) })
    const client = renderPage()
    await screen.findByRole('link', { name: 'alpha' })
    fail = true
    const before = reposCalls
    await userEvent.click(screen.getByRole('button', { name: 'Odśwież' }))
    await waitFor(() => expect(reposCalls).toBe(before + 1))
    await waitFor(() => {
      const state = client.getQueryCache().getAll()[0]?.state
      expect(state?.status).toBe('error')
      expect(state?.fetchStatus).toBe('idle')
    })
    expect(screen.getByRole('link', { name: 'alpha' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('refresh fetches the projects again', async () => {
    mockGithub()
    renderPage()
    await screen.findByRole('link', { name: 'alpha' })
    const before = reposCalls
    await userEvent.click(screen.getByRole('button', { name: 'Odśwież' }))
    await waitFor(() => expect(reposCalls).toBe(before + 1))
  })
})
