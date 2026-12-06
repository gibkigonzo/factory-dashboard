import { expect, test } from '@playwright/test'

const TOP_ROW = ['Nowe', 'Gotowe', 'Czeka na zgodę', 'W kolejce']
const BOTTOM_ROW = ['W toku', 'Twoja decyzja', 'Zablokowane', 'Zrobione']

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('phone shows one column and switches it from the menu', async ({ page }) => {
    await page.goto('/projects/wlasciciel/alpha')
    const picker = page.getByRole('button', { name: /Kolumna: Twoja decyzja/ })
    await expect(picker).toBeVisible()
    await expect(page.getByRole('link', { name: /Gotowe do decyzji/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Zablokowane/ })).toBeHidden()

    await picker.click()
    await expect(page.getByRole('menuitemradio')).toHaveCount(8)
    await page.getByRole('menuitemradio', { name: /Zablokowane/ }).click()
    await expect(page.getByRole('button', { name: /Kolumna: Zablokowane/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /#14/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Gotowe do decyzji/ })).toBeHidden()
  })

  test('from board to task screen at 390 px', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet')
    await expect(page.getByRole('button', { name: /Kolumna: Twoja decyzja/ })).toBeVisible()
    await page.getByRole('link', { name: /#33 / }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('#33 Budżet domowy dla kilku osób')
    await expect(page.getByRole('heading', { name: 'Ryzyko' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Plan' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Spec' })).toBeVisible()
  })

  test('from list to board and back', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'alpha' }).click()
    await expect(page).toHaveURL(/\/projects\/wlasciciel\/alpha$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('alpha')
    await expect(page.getByText('Taśma działa')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Repo na GitHubie' })).toHaveAttribute(
      'href',
      'https://github.com/wlasciciel/alpha',
    )
    await page.getByRole('link', { name: 'Projekty', exact: true }).first().click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projekty')
  })
})

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('desktop shows eight columns in two rows of four', async ({ page }) => {
    await page.goto('/projects/wlasciciel/alpha')
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(8)
    await expect(page.getByRole('button', { name: /Kolumna:/ })).toBeHidden()
    const tops: number[] = []
    for (const title of [...TOP_ROW, ...BOTTOM_ROW]) {
      const box = await page.getByRole('region', { name: title, exact: true }).boundingBox()
      tops.push(Math.round(box?.y ?? -1))
    }
    expect(new Set(tops.slice(0, 4)).size).toBe(1)
    expect(new Set(tops.slice(4)).size).toBe(1)
    expect(tops[4]).toBeGreaterThan(tops[0] ?? 0)
  })

  test('layout stays eight columns in 4x2 at the 1024 px breakpoint', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 })
    await page.goto('/projects/wlasciciel/alpha')
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(8)
    const tops: number[] = []
    for (const title of [...TOP_ROW, ...BOTTOM_ROW]) {
      const box = await page.getByRole('region', { name: title, exact: true }).boundingBox()
      tops.push(Math.round(box?.y ?? -1))
    }
    expect(new Set(tops.slice(0, 4)).size).toBe(1)
    expect(new Set(tops.slice(4)).size).toBe(1)
    expect(tops[4]).toBeGreaterThan(tops[0] ?? 0)
  })

  test('task title links to the task screen', async ({ page }) => {
    await page.goto('/projects/wlasciciel/alpha')
    const link = page.getByRole('link', { name: '#12 Gotowe do decyzji' })
    await expect(link).toHaveAttribute('href', '/projects/wlasciciel/alpha/tasks/12')
    await expect(link).not.toHaveAttribute('target', '_blank')
  })

  test('from board to task screen', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet')
    await page.getByRole('link', { name: /#33 / }).click()
    await expect(page).toHaveURL(/\/projects\/wlasciciel\/aplikacja-budzet\/tasks\/33$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('#33 Budżet domowy dla kilku osób')
    await expect(page.getByRole('heading', { name: 'Ryzyko' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Plan' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Spec' })).toBeVisible()
    await expect(page.getByText('Najważniejszy powód: zmiana dostępu do budżetu w strefie security.')).toBeVisible()
  })

  test('back link returns from the task screen to the board', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet')
    await page.getByRole('link', { name: /#33 / }).click()
    await expect(page).toHaveURL(/\/tasks\/33$/)
    await page.getByRole('link', { name: 'aplikacja-budzet', exact: true }).click()
    await expect(page).toHaveURL(/\/projects\/wlasciciel\/aplikacja-budzet$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('aplikacja-budzet')
  })

  test('card shows task details', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet')
    const card = page.getByRole('listitem').filter({ hasText: 'Zmiana waluty w ustawieniach' })
    await expect(card.getByText('Low')).toBeVisible()
    await expect(card.getByText('scaliłaby')).toBeVisible()
    await expect(card.getByRole('img', { name: 'Twoja ocena: zgoda' })).toBeVisible()
    await expect(card.getByText('runda 1 z 3')).toBeVisible()
    await expect(card.getByText('$1,08')).toBeVisible()
  })

  test('queued card shows the task it waits for', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet')
    const card = page.getByRole('listitem').filter({ hasText: 'Wykres wydatków w roku' })
    await expect(card.getByText('czeka na #38')).toBeVisible()
  })

  test('done column links to closed issues', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet')
    const done = page.getByRole('region', { name: 'Zrobione', exact: true })
    await expect(done.getByRole('listitem')).toHaveCount(5)
    await expect(done.getByRole('link', { name: 'Pokaż wszystkie (14)' })).toHaveAttribute(
      'href',
      'https://github.com/wlasciciel/aplikacja-budzet/issues?q=is%3Aissue+is%3Aclosed',
    )
  })
})
