import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SectionCard } from './SectionCard'

describe('SectionCard', () => {
  afterEach(cleanup)

  it('renders one h2 with the title and the children in the content container', () => {
    render(
      <SectionCard title="Tytuł">
        <p>Treść</p>
      </SectionCard>,
    )
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: 'Tytuł' })).toBeTruthy()
    const content = screen.getByText('Treść').closest('[data-slot="section-card-content"]')
    expect(content?.className).toContain('gap-4')
    expect(content?.className).toContain('px-(--card-spacing)')
  })

  it('renders the description only when given', () => {
    const { rerender } = render(<SectionCard title="T">x</SectionCard>)
    expect(document.querySelector('[data-slot="card-description"]')).toBeNull()
    rerender(
      <SectionCard title="T" description="Opis">
        x
      </SectionCard>,
    )
    expect(screen.getByText('Opis')).toBeTruthy()
  })

  it('passes the tone to the card', () => {
    const { container } = render(
      <SectionCard title="T" tone="destructive">
        x
      </SectionCard>,
    )
    expect(container.querySelector('[data-slot="card"]')?.className).toContain('ring-destructive/40')
  })

  it('compact gap uses the tighter spacing', () => {
    render(
      <SectionCard title="T" gap="compact">
        <p>x</p>
      </SectionCard>,
    )
    expect(screen.getByText('x').closest('[data-slot="section-card-content"]')?.className).toContain('gap-3')
  })
})
