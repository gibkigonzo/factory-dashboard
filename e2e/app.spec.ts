import { expect, test } from '@playwright/test'

for (let run = 1; run <= 20; run++) {
  test(`start page shows projects (run ${run})`, async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projekty')
  })
}

test('signed out owner lands on the login screen', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mock:auth_status', 'signed_out'))
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('button', { name: 'Zaloguj się przez GitHuba' })).toBeVisible()
})

test('signed in owner sees the projects list', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mock:auth_status', 'signed_in'))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projekty')
})
