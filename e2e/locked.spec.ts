import { expect, test, type Page } from '@playwright/test'
import { FAKE_SHEET_URL } from '../playwright.config'

const PASSWORD = 'curtain-up'

/** Stands in for the Google Sheet: right password → one show from the sheet; wrong → turned away. */
async function fakeSheet(page: Page) {
  const calls: string[] = []
  await page.route(FAKE_SHEET_URL, async (route) => {
    const { password } = JSON.parse(route.request().postData() ?? '{}') as { password?: string }
    calls.push(password ?? '')
    const now = new Date().toISOString()
    const body =
      password === PASSWORD
        ? {
            ok: true,
            sheetUrl: 'https://docs.google.com/spreadsheets/d/test',
            visits: [
              {
                id: 'from-sheet',
                title: 'Show From The Sheet',
                category: 'Theatre',
                venue: 'Young Vic',
                date: '2025-11-02',
                year: 2025,
                rating: 8,
                tenPlus: false,
                pricePaid: null,
                priceRetail: null,
                seat: '',
                people: [],
                notes: '',
                favourite: false,
                createdAt: now,
                updatedAt: now,
              },
            ],
          }
        : { ok: false, code: 'bad-password', error: 'That password isn’t right.' }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) })
  })
  return calls
}

test('the diary stays locked until the right password is entered', async ({ page }) => {
  const calls = await fakeSheet(page)
  await page.goto('#/')
  const password = page.getByPlaceholder('Password')
  await expect(password).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)

  await password.fill('wrong')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('alert')).toContainText('isn’t right')

  await password.fill(PASSWORD)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('link', { name: /Show From The Sheet/ })).toBeVisible()
  // One try with the wrong password, then only the right one (unlocking, and the sync that follows).
  expect(calls[0]).toBe('wrong')
  expect(calls.slice(1).every((p) => p === PASSWORD)).toBe(true)

  // Remembered on this device: no password next time.
  await page.reload()
  await expect(page.getByRole('link', { name: /Show From The Sheet/ })).toBeVisible()
  await expect(page.getByPlaceholder('Password')).toHaveCount(0)
})
