import { expect, test } from '@playwright/test'

test('signed out owner lands on the login screen', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mock:auth_status', 'signed_out'))
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('button', { name: 'Zaloguj się przez GitHuba' })).toBeVisible()
})

// Domyślna odpowiedź testowa `auth_status` to „zalogowany”, więc test nie ustawia żadnego klucza.
test('signed in owner sees the projects list', async ({ page }) => {
  await page.goto('/')
  await expect(page).not.toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projekty')
})
