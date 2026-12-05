import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

function setup(path = '/') {
  mockIPC((command) => {
    if (command === 'github_request') return { status: 200, body: { login: 'wlasciciel' } }
    throw new Error(`unexpected command ${command}`)
  })
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <h1>Projekty</h1> },
          { path: 'projects/:owner/:repo', element: <h1>Tablica</h1> },
        ],
      },
    ],
    { initialEntries: [path] },
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('AppShell', () => {
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('shows brand name and signed-in login', async () => {
    setup()

    expect(await screen.findByText('wlasciciel')).toBeTruthy()
    expect(screen.getByText('Factory Dashboard')).toBeTruthy()
  })

  it('navigation has only the Projekty item marked aria-current=page', async () => {
    setup()
    await screen.findByText('wlasciciel')

    const navs = screen.getAllByRole('navigation', { name: 'Główna' })
    expect(navs.length).toBe(2)
    for (const nav of navs) {
      const links = nav.querySelectorAll('a')
      expect(links.length).toBe(1)
      expect(links[0]?.textContent).toBe('Projekty')
      expect(links[0]?.getAttribute('aria-current')).toBe('page')
    }
  })

  it('keeps Projekty marked aria-current=page on the project board', async () => {
    setup('/projects/gibkigonzo/alpha')
    await screen.findByText('wlasciciel')

    for (const nav of screen.getAllByRole('navigation', { name: 'Główna' })) {
      expect(nav.querySelector('a')?.getAttribute('aria-current')).toBe('page')
    }
  })
})
