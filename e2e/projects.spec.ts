import { expect, test } from '@playwright/test'

test('cards show line state, counters and gate', async ({ page }) => {
  await page.goto('/')
  const alpha = page.getByRole('link', { name: 'alpha' })
  await expect(alpha).toHaveAttribute('href', 'https://github.com/wlasciciel/alpha')
  await expect(page.getByText('Taśma działa').first()).toBeVisible()
  await expect(page.getByText('Twoja decyzja').first()).toBeVisible()
  await expect(page.getByText(/z 20 ocenionych PR/).first()).toBeVisible()
})

test('network error and retry', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mock:projects', 'network-error'))
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Brak połączenia z GitHubem', { timeout: 15_000 })
  await page.evaluate(() => localStorage.removeItem('mock:projects'))
  await page.getByRole('button', { name: 'Spróbuj ponownie' }).click()
  await expect(page.getByRole('link', { name: 'alpha' })).toBeVisible()
})
