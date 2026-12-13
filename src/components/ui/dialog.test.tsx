import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from './dialog'

describe('Dialog', () => {
  afterEach(cleanup)

  it('close controls are labelled „Zamknij”', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Tytuł</DialogTitle>
          <DialogDescription>Opis</DialogDescription>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>,
    )
    expect(screen.getAllByRole('button', { name: 'Zamknij' })).toHaveLength(2)
    expect(screen.queryByText('Close')).toBeNull()
  })
})
