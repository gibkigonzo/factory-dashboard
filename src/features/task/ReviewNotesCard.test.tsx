import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ReviewNotesCard } from './ReviewNotesCard'

describe('ReviewNotesCard', () => {
  afterEach(cleanup)

  it('row: perspective, level badge and text', () => {
    render(
      <ReviewNotesCard
        notes={[
          { perspective: 'security', level: 'medium', summary: 'Pierwsza' },
          { perspective: 'tests', level: 'low', summary: 'Druga' },
        ]}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Uwagi recenzentów' })).toBeTruthy()
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]!).getByText('security')).toBeTruthy()
    expect(within(items[0]!).getByText('medium')).toBeTruthy()
    expect(within(items[0]!).getByText('Pierwsza')).toBeTruthy()
  })
})
