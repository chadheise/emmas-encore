import { expect, test, type Page } from '@playwright/test'

test('log a show, see it in the diary, then on the Venues stats with its map', async ({ page }) => {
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

  // Stats → Venues: the tab is on screen without scrolling, even on a phone, and the Young Vic has a pin.
  await page.goto('#/stats')
  const tab = page.getByRole('radiogroup', { name: 'Stats section' }).getByRole('radio', { name: 'Venues' })
  await expect(tab).toBeInViewport({ ratio: 1 })
  await tab.click()
  await expect(page.getByRole('heading', { name: 'Venue league table' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'West End bingo' })).toBeVisible()
  const map = page.getByRole('group', { name: /Map of (Theatreland|London)/ })
  await expect(map).toBeVisible()
  const pin = map.getByRole('button', { name: /^Young Vic:/ })
  await pin.click()
  await expect(page.getByRole('heading', { name: 'Young Vic' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'A Very Testy Evening' })).toBeVisible()
})

/** Adds a booked show a week from now, and returns its date. */
async function bookShow(page: Page, title: string) {
  const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)
  await page.goto('#/add?status=booked')
  await page.getByLabel('Show', { exact: false }).first().fill(title)
  await page.locator('#f-date').fill(soon)
  // The form guesses the time from the clock, so choose it to keep the test the same at any hour.
  await page.getByRole('radiogroup', { name: 'Performance time' }).getByRole('radio', { name: 'Evening' }).click()
  await page.getByRole('button', { name: /^Add/ }).last().click()
  await page.goto('#/plans')
  return soon
}

test('a booked show goes into Google Calendar (Android) with its time in London', async ({ page }) => {
  const soon = await bookShow(page, 'Calendar Test Show')
  await page.getByRole('button', { name: 'Add Calendar Test Show to my calendar' }).click()
  const sheet = page.getByRole('dialog', { name: /Add Calendar Test Show to your calendar/ })
  await expect(sheet).toBeVisible()
  const google = sheet.getByRole('link', { name: /Google Calendar/ })
  const href = new URL((await google.getAttribute('href'))!)
  expect(href.host).toBe('calendar.google.com')
  expect(href.searchParams.get('text')).toBe('🎭 Calendar Test Show')
  expect(href.searchParams.get('dates')).toBe(`${soon.replace(/-/g, '')}T193000/${soon.replace(/-/g, '')}T220000`)
  expect(href.searchParams.get('ctz')).toBe('Europe/London')
  expect(await google.getAttribute('target')).toBe('_blank')

  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(sheet).toBeHidden()
})

test('a booked show can be saved as a calendar file for other calendar apps', async ({ page }) => {
  const soon = await bookShow(page, 'Calendar Test Show')
  await page.getByRole('button', { name: 'Add Calendar Test Show to my calendar' }).click()
  const download = page.waitForEvent('download')
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Calendar file/ })
    .click()
  const file = await download
  expect(file.suggestedFilename()).toBe('calendar-test-show.ics')
  const text = await (await file.createReadStream()).toArray()
  const ics = Buffer.concat(text).toString('utf8')
  expect(ics).toContain('SUMMARY:🎭 Calendar Test Show')
  expect(ics).toContain(`DTSTART;TZID=Europe/London:${soon.replace(/-/g, '')}T193000`)
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('“Add all” lists each show for Google Calendar, and offers them all in one file', async ({ page }) => {
  await bookShow(page, 'First Booked Show')
  await bookShow(page, 'Second Booked Show')
  await page.getByRole('button', { name: 'Add all to my calendar' }).click()
  const sheet = page.getByRole('dialog', { name: 'Add your shows to your calendar' })
  for (const title of ['First Booked Show', 'Second Booked Show']) {
    const add = sheet.getByRole('link', { name: `Add ${title} to Google Calendar` })
    await expect(add).toHaveAttribute('href', /calendar\.google\.com/)
  }
  await expect(sheet.getByRole('button', { name: /All in one calendar file/ })).toBeVisible()
})

/** Fills in the add-a-show form, already open, and saves it. Waits for the form first, as it may still be loading. */
async function addShow(page: Page, title: string, venue: string) {
  const titleField = page.locator('#f-title')
  await expect(titleField).toBeEditable()
  await titleField.fill(title)
  const venueField = page.locator('#f-venue')
  await venueField.fill(venue)
  await venueField.press('Escape')
  await page.getByRole('button', { name: 'Add to diary' }).click()
  await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible()
}

test('works offline: log a show, and the illustrated map still shows it', async ({ page, context }) => {
  // The map only appears once there's a show, so log one while online first.
  await page.goto('#/add')
  await addShow(page, 'An Online Evening', 'The Old Vic')

  // Visit the map once while online so the dev server has sent every part of the app. (?tab=map is the Venues tab's old link.)
  await page.goto('#/stats?tab=map')
  await page.getByRole('radio', { name: 'Street map' }).click()
  await expect(page.locator('.street-map')).toBeVisible()
  await page.getByRole('radio', { name: 'Illustrated' }).click()
  await expect(page.getByRole('group', { name: /Map of (Theatreland|London)/ })).toBeVisible()

  await context.setOffline(true)
  // Move around without reloading, as the installed app does.
  await page.evaluate(() => (location.hash = '#/add'))
  await addShow(page, 'An Offline Evening', 'Young Vic')

  await page.evaluate(() => (location.hash = '#/stats?tab=venues'))
  const map = page.getByRole('group', { name: /Map of (Theatreland|London)/ })
  await expect(map.getByRole('button', { name: /^Young Vic:/ })).toBeVisible()
  await page.getByRole('radio', { name: 'Street map' }).click()
  await expect(page.getByText('You’re offline, so the street map can’t load.')).toBeVisible()
})

test('the diary can show just the shows that aren’t rated yet', async ({ page }) => {
  for (const [title, rating] of [
    ['A Rated Evening', '8'],
    ['An Unrated Evening', null],
  ] as const) {
    await page.goto('#/add')
    await page.getByLabel('Show', { exact: false }).first().fill(title)
    if (rating) await page.getByRole('radiogroup', { name: 'Rating' }).getByRole('radio', { name: rating, exact: true }).click()
    await page.getByRole('button', { name: 'Add to diary' }).click()
    await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible()
  }

  await page.getByRole('button', { name: 'More filters' }).click()
  await page.getByLabel('Minimum rating').selectOption('Not rated yet')
  await expect(page.getByRole('link', { name: /An Unrated Evening/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /A Rated Evening/ })).toBeHidden()
  await expect(page.getByText(/found/)).not.toContainText('avg')
})

test('on a phone, every stats filter and tab fits on screen without scrolling sideways', async ({ page }) => {
  // A live show and a screening, so all three filters (year, category, live or screening) appear.
  await page.addInitScript(() => {
    const now = new Date().toISOString()
    const show = (id: string, title: string, recorded: boolean) => ({
      id,
      title,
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
      recorded,
      createdAt: now,
      updatedAt: now,
    })
    if (!localStorage.getItem('encore:visits'))
      localStorage.setItem('encore:visits', JSON.stringify([show('a', 'A Live Evening', false), show('b', 'A Screened Evening', true)]))
  })
  await page.goto('#/stats')
  await expect(page.getByLabel('Live or screenings')).toBeInViewport({ ratio: 1 })
  for (const name of ['Overview', 'Patterns', 'Money', 'Over time', 'Venues', 'Milestones'])
    await expect(page.getByRole('radiogroup', { name: 'Stats section' }).getByRole('radio', { name })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
})

test('editing a show puts its title on a wide version of its poster', async ({ page }) => {
  await page.goto('#/add')
  await page.getByLabel('Show', { exact: false }).first().fill('Wicked')
  const venue = page.getByLabel('Venue')
  await venue.fill('Apollo Victoria Theatre')
  await venue.press('Escape')
  await page.getByRole('button', { name: 'Add to diary' }).click()
  await page.getByRole('link', { name: /Wicked/ }).click()

  const header = page.locator('header.poster-header')
  await expect(header.getByRole('heading', { level: 1, name: 'Wicked' })).toBeVisible()
  await expect(header).toContainText('Apollo Victoria Theatre')
  await expect(header.locator('svg').first()).toBeVisible()
  // The title has room of its own: it doesn't run under the show's drawing.
  const title = (await header.getByRole('heading', { level: 1 }).boundingBox())!
  const art = (await header.locator('.poster-header-art').boundingBox())!
  expect(title.x + title.width).toBeLessThanOrEqual(art.x + 1)
  // Close still works from on top of the poster.
  await header.getByRole('button', { name: 'Close' }).click()
  await expect(header).toBeHidden()

  // With posters turned off, the edit page has a plain heading.
  await page.goto('#/settings')
  await page.getByText('Posters on tickets').click()
  await expect(page.getByRole('checkbox', { name: /Posters on tickets/ })).not.toBeChecked()
  await page.goto('#/')
  await page.getByRole('link', { name: /Wicked/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Wicked' })).toBeVisible()
  await expect(page.locator('header.poster-header')).toHaveCount(0)
})

test('logging, editing and rating a show all use its poster, which follows the title as it changes', async ({ page }) => {
  await page.goto('#/add')
  const header = page.locator('header.poster-header')
  const art = header.locator('.poster-header-art')
  await expect(header.getByRole('heading', { level: 1, name: 'Log a show' })).toBeVisible()
  const blank = await art.innerHTML()

  const title = page.getByLabel('Show', { exact: false }).first()
  await title.fill('Wicked')
  await expect(header.getByRole('heading', { level: 1, name: 'Wicked' })).toBeVisible()
  await expect.poll(() => art.innerHTML()).not.toBe(blank)
  const wicked = await art.innerHTML()
  await title.press('Escape')
  await page.getByRole('button', { name: 'Add to diary' }).click()

  // Editing: renaming the show redraws its poster straight away.
  await page.getByRole('link', { name: /Wicked/ }).click()
  await expect(header.getByRole('heading', { level: 1, name: 'Wicked' })).toBeVisible()
  await page.getByLabel('Show', { exact: false }).first().fill('Hamlet')
  await expect(header.getByRole('heading', { level: 1, name: 'Hamlet' })).toBeVisible()
  await expect.poll(() => art.innerHTML()).not.toBe(wicked)
  await page.getByRole('button', { name: 'Close' }).click()

  // Rating a show: the same poster heading.
  await page.evaluate(() => {
    const visits = JSON.parse(localStorage.getItem('encore:visits') ?? '[]') as { id: string; title: string }[]
    location.hash = `#/rate/${visits.find((v) => v.title === 'Wicked')!.id}`
  })
  await expect(header.getByRole('heading', { level: 1, name: 'How was Wicked?' })).toBeVisible()
  expect(await art.innerHTML()).toBe(wicked)
  await expect(header.getByRole('button', { name: 'Close' })).toBeVisible()
})
