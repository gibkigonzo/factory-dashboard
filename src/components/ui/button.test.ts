import { describe, expect, it } from 'vitest'
import { buttonVariants } from './button'

describe('buttonVariants', () => {
  it('destructive variant uses the shared focus ring', () => {
    const classes = buttonVariants({ variant: 'destructive' })
    expect(classes).not.toContain('focus-visible:border-destructive/40')
    expect(classes).not.toContain('focus-visible:ring-destructive/20')
    expect(classes).not.toContain('dark:focus-visible:ring-destructive/40')
    expect(classes).toContain('focus-visible:ring-ring/50')
    expect(classes).toContain('dark:hover:bg-destructive/30')
  })
})
