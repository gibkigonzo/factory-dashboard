import { existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { test } from '@playwright/test'

// Ekran <nazwa> ma zrzut <nazwa>@<szerokość>.png, a gdy istnieje makieta design/<nazwa>.html,
// także wzorzec <nazwa>@<szerokość>.ref.png wyrenderowany w tej samej przeglądarce.
const SCREENS: { name: string; path: string; click?: string; scenario?: string; wait?: 'alert' | 'busy' | 'dialog' }[] =
  [
    { name: 'projects', path: '/' },
    { name: 'projects-empty', path: '/', scenario: 'empty' },
    { name: 'projects-loading', path: '/', scenario: 'loading', wait: 'busy' },
    { name: 'projects-error', path: '/', scenario: 'network-error', wait: 'alert' },
    { name: 'board', path: '/projects/wlasciciel/aplikacja-budzet' },
    { name: 'task', path: '/projects/wlasciciel/aplikacja-budzet/tasks/33' },
    { name: 'task-question', path: '/projects/wlasciciel/aplikacja-budzet/tasks/40' },
    { name: 'task-blocked', path: '/projects/wlasciciel/aplikacja-budzet/tasks/39' },
    {
      name: 'task-change',
      path: '/projects/wlasciciel/aplikacja-budzet/tasks/33',
      click: 'Poproś o zmianę',
      wait: 'dialog',
    },
    { name: 'task-reject', path: '/projects/wlasciciel/aplikacja-budzet/tasks/39', click: 'Odrzuć', wait: 'dialog' },
    { name: 'task-approval', path: '/projects/wlasciciel/aplikacja-budzet/tasks/41' },
    { name: 'login', path: '/login' },
    // Stan z kodem powstaje po kliknięciu w ekranie startowym.
    { name: 'login-code', path: '/login', click: 'Zaloguj się przez GitHuba' },
    { name: 'patterns', path: '/patterns' },
  ]
const WIDTHS = [390, 1280]
const OUT = process.env.FACTORY_SCREENSHOTS ?? 'screenshots'

mkdirSync(OUT, { recursive: true })

for (const screen of SCREENS) {
  for (const width of WIDTHS) {
    test(`${screen.name}@${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      // Wiek zadań („od 3 dni”) liczy się od teraz: stały czas daje powtarzalny zrzut.
      if (screen.name === 'board') await page.clock.setFixedTime(new Date('2026-12-04T10:00:00Z'))
      if (screen.scenario) {
        const scenario = screen.scenario
        await page.addInitScript((value) => localStorage.setItem('mock:projects', value), scenario)
      }
      await page.goto(screen.path)
      if (screen.wait === 'alert') await page.getByRole('alert').waitFor({ timeout: 20_000 })
      if (screen.wait === 'busy') await page.locator('[aria-busy="true"]').waitFor()
      // Trasy ładują się leniwie: zrzut dopiero po wyrenderowaniu ekranu i po załadowaniu czcionek.
      await page.locator('#root > *').first().waitFor()
      if (screen.click) {
        const button = page.getByRole('button', { name: screen.click })
        await button.waitFor()
        await button.click()
        // Okno komendy otwiera się od razu; ekran logowania pokazuje status z kodem.
        await (screen.wait === 'dialog' ? page.getByRole('dialog') : page.getByRole('status')).waitFor()
        // Kursor po kliknięciu nie może zostawić przycisku w stanie hover.
        await page.mouse.move(0, 0)
      }
      await page.waitForLoadState('networkidle')
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `${OUT}/${screen.name}@${width}.png`, fullPage: true, animations: 'disabled' })

      const design = resolve('design', `${screen.name}.html`)
      if (!existsSync(design)) return
      await page.goto(pathToFileURL(design).href)
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `${OUT}/${screen.name}@${width}.ref.png`, fullPage: true, animations: 'disabled' })
    })
  }
}
