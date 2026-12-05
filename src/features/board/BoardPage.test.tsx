import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installIpcMock } from '../../mocks/ipc'
import { BoardPage } from './BoardPage'

const COLUMN_TITLES = [
  'Nowe',
  'Gotowe',
  'Czeka na zgodę',
  'W kolejce',
  'W toku',
  'Twoja decyzja',
  'Zablokowane',
  'Zrobione',
]

function renderBoard(repo = 'alpha') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/projects/wlasciciel/${repo}`]}>
        <Routes>
          <Route path="/" element={<p>Lista projektów</p>} />
          <Route path="/projects/:owner/:repo" element={<BoardPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function sectionOf(title: string): HTMLElement {
  const heading = screen.getByText(title, { selector: 'h2 span' })
  return heading.closest('section') as HTMLElement
}

describe('BoardPage', () => {
  beforeEach(() => {
    localStorage.clear()
    installIpcMock()
  })

  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('column picker', async () => {
    const user = userEvent.setup()
    renderBoard()
    const picker = await screen.findByRole('button', { name: /Kolumna: Twoja decyzja/ })
    expect(picker.textContent).toContain('1')
    expect(sectionOf('Twoja decyzja').className).not.toContain('hidden')
    expect(sectionOf('Nowe').className).toContain('hidden')

    await user.click(picker)
    const items = await screen.findAllByRole('menuitemradio')
    expect(items.map((i) => i.textContent)).toEqual([
      'Nowe1',
      'Gotowe1',
      'Czeka na zgodę0',
      'W kolejce0',
      'W toku1',
      'Twoja decyzja1',
      'Zablokowane1',
      'Zrobione1',
    ])

    await user.click(screen.getByRole('menuitemradio', { name: /Zablokowane/ }))
    expect(await screen.findByRole('button', { name: /Kolumna: Zablokowane/ })).toBeTruthy()
    expect(sectionOf('Zablokowane').className).not.toContain('hidden')
    expect(sectionOf('Twoja decyzja').className).toContain('hidden')
  })

  it('empty column shows count 0 and no cards', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(await screen.findByRole('button', { name: /Kolumna:/ }))
    await user.click(await screen.findByRole('menuitemradio', { name: /W kolejce/ }))
    const picker = await screen.findByRole('button', { name: /Kolumna: W kolejce/ })
    expect(picker.textContent).toContain('0')
    expect(within(sectionOf('W kolejce')).queryAllByRole('link')).toHaveLength(0)
  })

  it('renders eight sections in column order with counts', async () => {
    renderBoard()
    await screen.findByRole('button', { name: /Kolumna:/ })
    const headings = screen.getAllByRole('heading', { level: 2, hidden: true })
    expect(headings.map((h) => h.querySelector('span')?.textContent)).toEqual(COLUMN_TITLES)
    expect(headings.map((h) => h.querySelectorAll('span')[1]?.textContent)).toEqual([
      '1',
      '1',
      '0',
      '0',
      '1',
      '1',
      '1',
      '1',
    ])
  })

  it('done column links to all closed issues', async () => {
    renderBoard()
    await screen.findByRole('button', { name: /Kolumna:/ })
    const link = within(sectionOf('Zrobione')).getByRole('link', { name: /Pokaż wszystkie \(1\)/ })
    expect(link.getAttribute('href')).toBe('https://github.com/wlasciciel/alpha/issues?q=is%3Aissue+is%3Aclosed')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(within(sectionOf('Nowe')).queryByText(/Pokaż wszystkie/)).toBeNull()
  })

  it('done column header counts all closed tasks, not the cards', async () => {
    renderBoard('aplikacja-budzet')
    await screen.findByRole('button', { name: /Kolumna:/ })
    const done = sectionOf('Zrobione')
    expect(within(done).getAllByRole('listitem')).toHaveLength(5)
    expect(done.querySelector('h2')?.querySelectorAll('span')[1]?.textContent).toBe('14')
  })

  it('done column without closed tasks has no link', async () => {
    renderBoard('beta')
    await screen.findByText('Zatrzymana')
    expect(screen.queryByText(/Pokaż wszystkie/)).toBeNull()
  })

  it('header', async () => {
    renderBoard()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('alpha')
    expect(screen.getByRole('link', { name: 'Projekty' }).getAttribute('href')).toBe('/')
    expect(await screen.findByText('Taśma działa')).toBeTruthy()
    expect(screen.getByText(/^5 otwartych zadań · odświeżono/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Repo na GitHubie' }).getAttribute('href')).toBe(
      'https://github.com/wlasciciel/alpha',
    )
    expect(screen.queryByText('Nowe zadanie')).toBeNull()
  })

  it('header shows the limit and the reason of a stopped line', async () => {
    renderBoard('gamma')
    expect(await screen.findByText(/^Limit do \d\d:\d\d$/)).toBeTruthy()
    expect(screen.getByText(/^Etapy ruszą same o \d\d:\d\d\.$/)).toBeTruthy()
    cleanup()
    renderBoard('beta')
    expect(await screen.findByText('Zatrzymana')).toBeTruthy()
    expect(screen.getByText('Powód: Stop: przegląd kosztów')).toBeTruthy()
  })
})
