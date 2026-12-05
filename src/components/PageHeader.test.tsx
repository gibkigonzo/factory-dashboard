import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { PageHeader } from './PageHeader'

describe('PageHeader', () => {
  afterEach(cleanup)

  it('renders title, description and actions', () => {
    render(
      <MemoryRouter>
        <PageHeader title="Projekty" description="Opis ekranu" actions={<button type="button">Odśwież</button>} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Projekty')
    expect(screen.getByText('Opis ekranu')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Odśwież' })).toBeTruthy()
  })

  it('renders the status slot under the description', () => {
    render(
      <MemoryRouter>
        <PageHeader title="Tablica" description="Opis" status={<span>Stan taśmy</span>} />
      </MemoryRouter>,
    )
    const description = screen.getByText('Opis')
    const status = screen.getByText('Stan taśmy')
    expect(description.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders back link only when given', () => {
    const { rerender } = render(
      <MemoryRouter>
        <PageHeader title="Tablica" />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('link')).toBeNull()

    rerender(
      <MemoryRouter>
        <PageHeader title="Tablica" back={{ to: '/', label: 'Projekty' }} />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Projekty' })
    expect(link.getAttribute('href')).toBe('/')
  })
})
