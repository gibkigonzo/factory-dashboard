import { expect, test, type Locator, type Page } from '@playwright/test'

const START = 'Zaloguj się przez GitHuba'

async function openCodeScreen(page: Page) {
  await page.goto('/login')
  await page.getByRole('button', { name: START }).click()
  await expect(page.getByLabel('Kod urządzenia')).toHaveText('WDJB-MJHT')
}

function codeTargets(page: Page) {
  return [
    page.getByRole('link', { name: 'Otwórz GitHuba' }),
    page.getByRole('button', { name: 'Skopiuj kod' }),
    page.getByRole('button', { name: 'Anuluj' }),
  ]
}

async function expectHeight(target: Locator) {
  const box = await target.boundingBox()
  expect(box?.height).toBe(32)
}

// Point 5 px left of the target's edge, at its vertical center.
async function pointOutside(target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('target has no box')
  return { x: box.x - 5, y: box.y + box.height / 2 }
}

for (const width of [390, 1280]) {
  test(`login buttons and link are 32 px high at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/login')
    await expectHeight(page.getByRole('button', { name: START }))
    await page.getByRole('button', { name: START }).click()
    await expect(page.getByLabel('Kod urządzenia')).toHaveText('WDJB-MJHT')
    for (const target of codeTargets(page)) {
      await expectHeight(target)
    }
  })
}

test.describe('on phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('login targets react to taps up to 6 px outside their edge on phone', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (text: string) => {
            ;(window as unknown as { copied: string }).copied = text
            return Promise.resolve()
          },
        },
      })
    })

    await page.goto('/login')
    const start = page.getByRole('button', { name: START })
    const startPoint = await pointOutside(start)
    await page.mouse.click(startPoint.x, startPoint.y)
    await expect(page.getByLabel('Kod urządzenia')).toHaveText('WDJB-MJHT')

    const [link, copy, cancel] = codeTargets(page)

    const linkPoint = await pointOutside(link)
    const insideLink = await page.evaluate(({ x, y }) => {
      const hit = document.elementFromPoint(x, y)
      return hit?.closest('a')?.textContent?.includes('Otwórz GitHuba') ?? false
    }, linkPoint)
    expect(insideLink).toBe(true)

    const copyPoint = await pointOutside(copy)
    await page.mouse.click(copyPoint.x, copyPoint.y)
    await expect.poll(() => page.evaluate(() => (window as unknown as { copied?: string }).copied)).toBe('WDJB-MJHT')

    const cancelPoint = await pointOutside(cancel)
    await page.mouse.click(cancelPoint.x, cancelPoint.y)
    await expect(start).toBeVisible()
  })

  test('cancel returns to the start screen', async ({ page }) => {
    await openCodeScreen(page)
    await page.getByRole('button', { name: 'Anuluj' }).click()
    await expect(page.getByRole('button', { name: START })).toBeVisible()
  })
})
