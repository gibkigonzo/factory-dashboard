import { expect, test, type Page } from '@playwright/test'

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

  test('review notes card', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await expect(page.getByRole('heading', { name: 'Uwagi recenzentów' })).toBeVisible()
    await expect(
      page.getByText('Zaproszenie do budżetu nie wygasa, więc stary link daje dostęp także po usunięciu osoby.'),
    ).toBeVisible()
    await expect(page.getByText('Brak testu, że usunięty członek traci dostęp do budżetu od razu.')).toBeVisible()
    await expect(page.getByText('Brakuje wariantu odznaki w Design Systemie.')).toHaveCount(0)
  })

  const lastPost = (page: Page) => page.evaluate(() => localStorage.getItem('mock:last_post'))

  test('answers the question with option A', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/40')
    await page.getByRole('button', { name: 'Wybierz A' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Wysłano. Taśma odpowie za kilka minut.' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Wybierz B' })).toBeDisabled()
    expect(JSON.parse((await lastPost(page)) ?? 'null')).toEqual({
      path: '/repos/wlasciciel/aplikacja-budzet/issues/40/comments',
      body: { body: '/plan A' },
    })
  })

  test('sends another answer', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/40')
    await page.getByRole('button', { name: 'Inna odpowiedź' }).click()
    await expect(page.getByRole('button', { name: 'Wyślij' })).toBeDisabled()
    await page.getByLabel('Twoja odpowiedź').fill('wolę CSV')
    await page.getByRole('button', { name: 'Wyślij' }).click()
    await expect(page.getByText('Wysłano. Taśma odpowie za kilka minut.')).toBeVisible()
    expect(JSON.parse((await lastPost(page)) ?? 'null')).toMatchObject({ body: { body: '/plan wolę CSV' } })
  })

  test('task with a question', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/40')
    await expect(page.getByText('Pytanie do Ciebie')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Który format wyciągu obsłużyć najpierw?' })).toBeVisible()
    await expect(page.getByText('MT940', { exact: true })).toBeVisible()
    await expect(page.getByText('Najwięcej banków go eksportuje; mapowanie kolumn na bank.')).toBeVisible()
    await expect(page.getByText('rekomendacja')).toHaveCount(1)
    await expect(page.getByRole('button', { name: /Wybierz|Inna odpowiedź/ })).toHaveCount(4)
    await expect(page.getByText('Pytanie obcego autora')).toHaveCount(0)
  })

  test('blocked task', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/39')
    await expect(page.getByText('Zablokowane', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Implementer nie dokończył zadania' })).toBeVisible()
    await expect(page.getByText('Brak klucza API Google w sekretach projektu', { exact: false })).toBeVisible()
    await expect(page.getByRole('button', { name: /Wznów zadanie|Odrzuć/ })).toHaveCount(2)
    await expect(page.getByText('Powód obcego autora')).toHaveCount(0)
  })

  test('resumes the blocked task', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/39')
    await page.getByRole('button', { name: 'Wznów zadanie' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Wysłano. Taśma odpowie za kilka minut.' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Wznów zadanie' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Odrzuć' })).toBeDisabled()
    expect(JSON.parse((await lastPost(page)) ?? 'null')).toEqual({
      path: '/repos/wlasciciel/aplikacja-budzet/issues/39/labels',
      body: { labels: ['ready'] },
    })
  })

  test('rejects the blocked task after confirmation', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/39')
    await page.getByRole('button', { name: 'Odrzuć' }).click()
    await expect(page.getByRole('dialog', { name: 'Odrzucić zadanie?' })).toBeVisible()
    expect(await lastPost(page)).toBeNull()
    await page.getByRole('dialog').getByRole('button', { name: 'Odrzuć' }).click()
    await expect(page.getByText('Wysłano. Taśma odpowie za kilka minut.')).toBeVisible()
    expect(JSON.parse((await lastPost(page)) ?? 'null')).toEqual({
      path: '/repos/wlasciciel/aplikacja-budzet/issues/39/comments',
      body: { body: '/reject' },
    })
  })

  test('approves the plan', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/41')
    await expect(page.getByText('Plan dodaje nowy pakiet', { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Zatwierdź plan' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Wysłano. Taśma odpowie za kilka minut.' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Zatwierdź plan' })).toBeDisabled()
    expect(JSON.parse((await lastPost(page)) ?? 'null')).toEqual({
      path: '/repos/wlasciciel/aplikacja-budzet/issues/41/comments',
      body: { body: '/approve' },
    })
  })

  test('sends /change from the decision card', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await expect(page.getByRole('heading', { name: 'Twoja decyzja' })).toBeVisible()
    await page.getByRole('button', { name: 'Poproś o zmianę' }).click()
    await expect(page.getByRole('button', { name: 'Wyślij' })).toBeDisabled()
    await page.getByLabel('Uwagi do zmiany').fill('popraw nagłówek')
    await page.getByRole('button', { name: 'Wyślij' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Wysłano. Taśma odpowie za kilka minut.' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Poproś o zmianę' })).toBeDisabled()
    expect(JSON.parse((await lastPost(page)) ?? 'null')).toEqual({
      path: '/repos/wlasciciel/aplikacja-budzet/issues/233/comments',
      body: { body: '/change popraw nagłówek' },
    })
  })

  test('rejects only after confirmation', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await page.getByRole('button', { name: 'Odrzuć' }).click()
    await expect(page.getByRole('dialog', { name: 'Odrzucić zadanie?' })).toBeVisible()
    expect(await lastPost(page)).toBeNull()
    await page.getByRole('dialog').getByRole('button', { name: 'Odrzuć' }).click()
    await expect(page.getByText('Wysłano. Taśma odpowie za kilka minut.')).toBeVisible()
    expect(JSON.parse((await lastPost(page)) ?? 'null')).toMatchObject({ body: { body: '/reject' } })
  })

  test('decision card', async ({ page }) => {
    await page.goto('/projects/wlasciciel/aplikacja-budzet/tasks/33')
    await expect(page.getByRole('heading', { name: 'Twoja decyzja' })).toBeVisible()
    await expect(
      page.getByText('Poziom High: zmiana wymaga dokładnego sprawdzenia. Fabryka niczego nie scala, PR scalasz Ty.'),
    ).toBeVisible()
    await expect(page.getByText('3 z 3')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Scal na GitHubie' })).toHaveAttribute(
      'href',
      'https://github.com/wlasciciel/aplikacja-budzet/pull/233',
    )
    await expect(page.getByRole('button', { name: 'Poproś o zmianę' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Zrzuty ekranu' })).toBeVisible()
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
