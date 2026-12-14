import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LoginHeading } from './LoginHeading'

describe('LoginHeading', () => {
  afterEach(cleanup)

  it('renders exactly one level-1 heading with the title and a paragraph with the description', () => {
    render(<LoginHeading title="Tytuł" description="Opis" />)

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]?.textContent).toBe('Tytuł')
    expect(screen.getByText('Opis').tagName).toBe('P')
  })
})
