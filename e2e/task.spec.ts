import { expect, test } from '@playwright/test'

test.describe('task screen', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('opens the task screen with back link and title', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('#33 Budżet domowy dla kilku osób')
    await expect(page.getByRole('link', { name: 'aplikacja-budzet' })).toHaveAttribute(
      'href',
      '/projects/wlasciciel/aplikacja-budzet',
    )
    await expect(page.getByRole('heading', { name: 'Spec' })).toBeVisible()
    await expect(page.getByText('Kilka osób prowadzi wspólny budżet domowy')).toBeVisible()
    await expect(page.getByText('Członek widzi i dodaje wydatki wspólnego budżetu.')).toBeVisible()
  })

  test('plan card', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await expect(page.getByRole('heading', { name: 'Plan' })).toBeVisible()
    await expect(page.getByText('Szacunek: 90 linii, 4 pliki · prognoza High')).toBeVisible()
    await expect(page.getByText('Odrzucone: lista adresów e-mail w samym budżecie')).toBeVisible()
  })

  test('risk card', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await expect(page.getByRole('heading', { name: 'Ryzyko' })).toBeVisible()
    await expect(page.getByText('Najważniejszy powód: zmiana dostępu do budżetu w strefie security.')).toBeVisible()
    await expect(page.getByText('Zachowanie i odwracalność')).toBeVisible()
    await expect(page.getByText('Komplet dowodów dla Low.')).toBeVisible()
    for (const name of ['Strefy', 'Brak testów', 'Rozmiar', 'Dowody']) {
      await expect(page.getByText(name, { exact: true })).toBeVisible()
    }
    await expect(page.getByText('Zmienia, kto widzi budżet: dane innych osób trafiają do zaproszonych.')).toBeVisible()
    await expect(page.getByText('Tekst obcego autora')).toHaveCount(0)
  })

  test('shows the PR link', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await expect(page.getByRole('link', { name: '#233' })).toHaveAttribute(
      'href',
      'https://github.com/wlasciciel/aplikacja-budzet/pull/233',
    )
    await expect(page.getByRole('link', { name: 'Zrzuty ekranu' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Log przebiegu' })).toHaveAttribute(
      'href',
      'https://github.com/wlasciciel/aplikacja-budzet/actions/runs/9001',
    )
  })
})
