import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 800 } })

test('login buttons and link are accessible with 44 px touch targets', async ({ page }) => {
  await page.goto('/login')
  const start = page.getByRole('button', { name: 'Zaloguj się przez GitHuba' })
  await start.click()

  const link = page.getByRole('link', { name: 'Otwórz GitHuba' })
  await expect(link).toHaveAttribute('href', 'https://github.com/login/device')
  for (const target of [
    link,
    page.getByRole('button', { name: 'Skopiuj kod' }),
    page.getByRole('button', { name: 'Anuluj' }),
  ]) {
    const box = await target.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)
  }
})

test('cancel returns to the start screen', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Zaloguj się przez GitHuba' }).click()
  await expect(page.getByLabel('Kod urządzenia')).toHaveText('WDJB-MJHT')
  await page.getByRole('button', { name: 'Anuluj' }).click()
  await expect(page.getByRole('button', { name: 'Zaloguj się przez GitHuba' })).toBeVisible()
})
