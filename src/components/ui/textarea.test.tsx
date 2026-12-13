import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Textarea } from './textarea'

describe('Textarea', () => {
  afterEach(cleanup)

  it('textarea is at least three lines tall', () => {
    render(<Textarea aria-label="Pole" />)
    const classes = screen.getByRole('textbox').className.split(' ')
    expect(classes).toContain('min-h-[calc(3lh+1.125rem)]')
    expect(classes).not.toContain('min-h-16')
  })
})
