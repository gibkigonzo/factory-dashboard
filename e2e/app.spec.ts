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

test('signed in owner sees the projects list in 20 consecutive cold starts', async ({ browser, baseURL }) => {
  test.setTimeout(120_000)
  for (let run = 1; run <= 20; run++) {
    const context = await browser.newContext({ baseURL })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 }), `run ${run}`).toHaveText('Projekty')
    await context.close()
  }
})
