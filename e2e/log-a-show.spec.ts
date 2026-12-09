import { expect, test } from '@playwright/test'

test('log a show, see it in the diary, then on the stats map', async ({ page }) => {
  await page.goto('#/add')
  await page.getByLabel('Show', { exact: false }).first().fill('A Very Testy Evening')
  const venue = page.getByLabel('Venue')
  await venue.fill('Young Vic')
  await venue.press('Escape')
  await page.getByRole('radiogroup', { name: 'Rating' }).getByRole('radio', { name: '9', exact: true }).click()
  await page.getByRole('button', { name: 'Add to diary' }).click()

  // Back in the diary, with a poster beside it.
  const card = page.getByRole('link', { name: /A Very Testy Evening/ })
  await expect(card).toBeVisible()
  await expect(card.locator('svg').first()).toBeVisible()

  // Stats → Map: the Young Vic has a pin.
  await page.goto('#/stats?tab=map')
  const map = page.getByRole('group', { name: /Map of (Theatreland|London)/ })
  await expect(map).toBeVisible()
  const pin = map.getByRole('button', { name: /^Young Vic:/ })
  await pin.click()
  await expect(page.getByRole('heading', { name: 'Young Vic' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'A Very Testy Evening' })).toBeVisible()
})

test('a booked show can be added to the phone’s calendar', async ({ page }) => {
  const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)
  await page.goto('#/add?status=booked')
  await page.getByLabel('Show', { exact: false }).first().fill('Calendar Test Show')
  await page.locator('#f-date').fill(soon)
  await page.getByRole('button', { name: /^Add/ }).last().click()

  await page.goto('#/plans')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Add Calendar Test Show to my calendar' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('calendar-test-show.ics')
  const text = await (await file.createReadStream()).toArray()
  const ics = Buffer.concat(text).toString('utf8')
  expect(ics).toContain('SUMMARY:🎭 Calendar Test Show')
  expect(ics).toContain(`DTSTART;TZID=Europe/London:${soon.replace(/-/g, '')}T193000`)
})
