import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VerdictButtons } from './VerdictButtons'

function setup(props: Partial<Parameters<typeof VerdictButtons>[0]> = {}) {
  const onSend = vi.fn(() => Promise.resolve(true))
  render(<VerdictButtons change reject onSend={onSend} pending={false} sent={false} error={false} {...props} />)
  return { onSend, user: userEvent.setup() }
}

describe('VerdictButtons', () => {
  afterEach(cleanup)

  it('change panel', async () => {
    const { onSend, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Poproś o zmianę' }))
    const send = screen.getByRole('button', { name: 'Wyślij' })
    expect((send as HTMLButtonElement).disabled).toBe(true)
    await user.type(screen.getByLabelText('Uwagi do zmiany'), '   ')
    expect((send as HTMLButtonElement).disabled).toBe(true)
    await user.type(screen.getByLabelText('Uwagi do zmiany'), 'popraw nagłówek')
    await user.click(send)
    expect(onSend).toHaveBeenCalledExactlyOnceWith('/change', '   popraw nagłówek')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('primary action is first in the 8 px stack', () => {
    setup({ primary: <a href="https://example.com">Scal</a> })
    const primary = screen.getByRole('link', { name: 'Scal' })
    const stack = primary.parentElement
    expect(stack?.className).toContain('gap-2')
    expect(stack?.firstElementChild).toBe(primary)
    expect(stack?.children[1]?.textContent).toBe('Poproś o zmianę')
    expect(stack?.children[2]?.textContent).toBe('Odrzuć')
  })

  it('cancel sends nothing', async () => {
    const { onSend, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Poproś o zmianę' }))
    await user.click(screen.getByRole('button', { name: 'Anuluj' }))
    expect(onSend).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect((screen.getByRole('button', { name: 'Poproś o zmianę' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('reject needs confirmation', async () => {
    const { onSend, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    expect(screen.getByRole('dialog', { name: 'Odrzucić zadanie?' })).toBeTruthy()
    expect(onSend).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Anuluj' }))
    expect(onSend).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    // the dialog hides the page behind it, so this is the confirmation button
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    expect(onSend).toHaveBeenCalledExactlyOnceWith('/reject')
  })

  it('resume variant shows „Wznów zadanie” first and calls onResume', async () => {
    const onResume = vi.fn(() => Promise.resolve(true))
    const { onSend, user } = setup({ change: false, onResume })
    const names = screen.getAllByRole('button').map((button) => button.textContent)
    expect(names).toEqual(['Wznów zadanie', 'Odrzuć'])
    await user.click(screen.getByRole('button', { name: 'Wznów zadanie' }))
    expect(onResume).toHaveBeenCalledOnce()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('resume button is disabled after sending', () => {
    setup({ change: false, onResume: () => Promise.resolve(true), sent: true })
    expect((screen.getByRole('button', { name: 'Wznów zadanie' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('sent state', () => {
    setup({ sent: true })
    expect(screen.getByRole('status').textContent).toBe('Wysłano. Taśma odpowie za kilka minut.')
    expect((screen.getByRole('button', { name: 'Poproś o zmianę' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Odrzuć' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('error alert keeps buttons active', () => {
    setup({ error: true })
    expect(screen.getByRole('alert').textContent).toBe('Nie udało się wysłać. Spróbuj ponownie.')
    expect(screen.queryByRole('status')).toBeNull()
    expect((screen.getByRole('button', { name: 'Odrzuć' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('pending disables the send buttons', async () => {
    const { user } = setup({ pending: true })
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    const confirm = screen.getAllByRole('button', { name: 'Odrzuć' }).at(-1) as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
  })

  it('pending disables „Wyślij” in the change panel', async () => {
    const { onSend, user } = setup({ pending: true })
    await user.click(screen.getByRole('button', { name: 'Poproś o zmianę' }))
    await user.type(screen.getByLabelText('Uwagi do zmiany'), 'popraw nagłówek')
    const send = screen.getByRole('button', { name: 'Wyślij' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    await user.click(send)
    expect(onSend).not.toHaveBeenCalled()
  })
})
