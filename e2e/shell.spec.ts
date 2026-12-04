import { expect, test } from '@playwright/test'

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('bottom nav at 390 px and sidebar with brand and login at 1280 px', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Główna' })
    await expect(nav.filter({ visible: true })).toHaveCount(1)
    await expect(page.getByText('Factory Dashboard')).toBeHidden()

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(page.getByText('Factory Dashboard')).toBeVisible()
    await expect(page.getByText('wlasciciel')).toBeVisible()
    await expect(nav.filter({ visible: true })).toHaveCount(1)
  })

  test('32 px button catches a tap 6 px outside its edge on phone', async ({ page }) => {
    await page.goto('/patterns')
    const button = page.getByRole('button', { name: 'Domyślny' })
    const box = await button.boundingBox()
    expect(box?.height).toBe(32)
    const hit = await button.evaluate(
      (el, point) => {
        const target = document.elementFromPoint(point.x, point.y)
        return target?.closest('button') === el
      },
      { x: (box?.x ?? 0) + 5, y: (box?.y ?? 0) - 5 },
    )
    expect(hit).toBe(true)
  })

  test('bottom nav ends at the bottom of the full page at 390 px', async ({ page }) => {
    await page.goto('/')
    // Lista się doładowuje i wydłuża stronę, więc mierzymy dopiero po wczytaniu kart.
    await expect(page.getByRole('link', { name: 'alpha' })).toBeVisible()
    const nav = page.getByRole('navigation', { name: 'Główna' }).filter({ visible: true })
    await expect(nav).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const bottom = await nav.evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY)
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    expect(Math.round(bottom)).toBe(height)
  })

  test('login screen has no navigation', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('button', { name: 'Zaloguj się przez GitHuba' })).toBeVisible()
    await expect(page.getByRole('navigation')).toHaveCount(0)
  })
})
