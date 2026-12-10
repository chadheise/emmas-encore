import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { migrate, SETTINGS_VERSION } from './lib/saved'
import type { Settings } from './lib/types'

describe('logging a show', () => {
  it('validates, saves, lists in the diary and updates stats', async () => {
    window.location.hash = '#/add'
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Add to diary' }))
    expect(screen.getByText('What did you see?')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Show/), 'Hamlet')
    await user.type(screen.getByLabelText(/Venue/), 'The Old Vic')
    await user.click(screen.getByRole('radio', { name: /10\+/ }))
    await user.click(screen.getByRole('button', { name: /More details/ }))
    await user.type(screen.getByLabelText('Price paid'), '25')
    await user.type(screen.getByLabelText('Retail / face value'), '85')
    expect(screen.getByText(/You saved £60.00/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('Went with'), 'Sophie{Enter}')
    await user.click(screen.getByRole('button', { name: 'Add to diary' }))

    const card = await screen.findByRole('link', { name: /Hamlet/ })
    expect(within(card).getByLabelText('Rated 10+ out of 10')).toBeInTheDocument()
    expect(within(card).getByText('Sophie')).toBeInTheDocument()

    const saved = JSON.parse(localStorage.getItem('encore:visits')!)
    expect(saved[0]).toMatchObject({
      title: 'Hamlet',
      venue: 'The Old Vic',
      rating: 10,
      tenPlus: true,
      pricePaid: 25,
      priceRetail: 85,
      people: ['Sophie'],
    })
  })
})

describe('migration', () => {
  it('moves old Musical entries under Theatre', async () => {
    localStorage.setItem('encore:settings', JSON.stringify({ theme: 'light', categories: ['Theatre', 'Musical', 'Comedy'] }))
    localStorage.setItem(
      'encore:visits',
      JSON.stringify([
        {
          id: 'a',
          title: 'Wicked',
          category: 'Musical',
          venue: 'Apollo Victoria Theatre',
          date: '2026-01-01',
          time: null,
          rating: 9,
          tenPlus: false,
          pricePaid: null,
          priceRetail: null,
          seat: '',
          people: [],
          notes: '',
          favourite: false,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      ]),
    )
    window.location.hash = '#/'
    render(<App />)
    expect(await screen.findByRole('link', { name: /Wicked/ })).toHaveTextContent('Theatre')
    await new Promise((r) => setTimeout(r, 0))
    expect(JSON.parse(localStorage.getItem('encore:settings')!)).toMatchObject({ version: SETTINGS_VERSION, categories: ['Theatre', 'Comedy'] })
    expect(JSON.parse(localStorage.getItem('encore:visits')!)[0]).toMatchObject({ category: 'Theatre', year: 2026 })
  })
})

describe('migration to v5', () => {
  it('drops the old history-loaded marker and keeps everything else', () => {
    const old = { version: 4, theme: 'dark', categories: ['Theatre'], seeded: 5, goals: { '2026': 60 } } as Settings
    const [, st] = migrate([], old)
    expect(st).toEqual({ version: SETTINGS_VERSION, theme: 'dark', categories: ['Theatre'], goals: { '2026': 60 } })
  })
})

describe('year-only shows', () => {
  it('saves a show with just a title and a year', async () => {
    window.location.hash = '#/add'
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText(/Show/), 'Vanya')
    await user.click(screen.getByRole('radio', { name: 'Just the year' }))
    const year = screen.getByLabelText(/When/)
    await user.clear(year)
    await user.type(year, '2023')
    await user.click(screen.getByRole('button', { name: 'Add to diary' }))
    const card = await screen.findByRole('link', { name: /Vanya/ })
    expect(within(card).getByLabelText('Not rated')).toBeInTheDocument()
    expect(screen.getByText(/no exact date/)).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('encore:visits')!)[0]).toMatchObject({ title: 'Vanya', year: 2023, date: null, venue: '', rating: null })
  })
})

describe('plans', () => {
  it('books a show, then rates it after the night and moves it into the diary', async () => {
    window.location.hash = '#/add?status=booked'
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText(/Show/), 'Wicked')
    // Picking a known show fills in the venue from the built-in list.
    await user.tab()
    expect(screen.getByLabelText(/Venue/)).toHaveValue('Apollo Victoria Theatre')
    const date = screen.getByLabelText(/When/)
    await user.clear(date)
    await user.type(date, '2099-05-01')
    await user.click(screen.getByRole('button', { name: 'Add to coming up' }))
    expect(await screen.findByRole('heading', { name: 'Coming up' })).toBeInTheDocument()
    expect(screen.getByText('Wicked')).toBeInTheDocument()
    const saved = JSON.parse(localStorage.getItem('encore:visits')!)
    expect(saved[0]).toMatchObject({ title: 'Wicked', status: 'booked', date: '2099-05-01', rating: null, format: 'Musical', runtime: 165 })

    // Rate it ("Tonight" mode).
    window.location.hash = `#/rate/${saved[0].id}`
    await user.click(await screen.findByRole('radio', { name: '9' }))
    await user.click(screen.getByRole('button', { name: 'Add to diary' }))
    const card = await screen.findByRole('link', { name: /Wicked/ })
    expect(within(card).getByLabelText('Rated 9 out of 10')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('encore:visits')!)[0].status).toBeUndefined()
  })

  it('adds to the wishlist with a closing date', async () => {
    window.location.hash = '#/add?status=wishlist'
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText(/Show/), 'Dear England')
    await user.type(screen.getByLabelText(/Closing date/), '2099-01-31')
    await user.click(screen.getByRole('button', { name: 'Add to wishlist' }))
    expect(await screen.findByRole('heading', { name: 'Wishlist' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Booked it/ })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('encore:visits')!)[0]).toMatchObject({ status: 'wishlist', closingDate: '2099-01-31', date: null })
  })
})

describe('date shortcuts', () => {
  it('logs a show for last night with one tap', async () => {
    window.location.hash = '#/add'
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText(/Show/), 'Hamlet')
    await user.click(screen.getByRole('radio', { name: 'Last night' }))
    await user.click(screen.getByRole('button', { name: 'Add to diary' }))
    await screen.findByRole('link', { name: /Hamlet/ })
    const { showDayISO } = await import('./lib/format')
    expect(JSON.parse(localStorage.getItem('encore:visits')!)[0]).toMatchObject({ date: showDayISO(-1), time: 'evening' })
  })
})

describe('canonical names', () => {
  it('merges spellings when upgrading, and drops the old sync settings', async () => {
    localStorage.setItem(
      'encore:settings',
      JSON.stringify({ version: 3, theme: 'light', categories: ['Theatre'], supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'k' }),
    )
    const base = {
      category: 'Theatre',
      year: 2026,
      date: null,
      time: null,
      rating: 8,
      tenPlus: false,
      pricePaid: null,
      priceRetail: null,
      seat: '',
      people: [],
      notes: '',
      favourite: false,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    }
    localStorage.setItem(
      'encore:visits',
      JSON.stringify([
        { ...base, id: 'a', title: 'two strangers', venue: 'criterion theatre' },
        { ...base, id: 'b', title: 'Hello Dolly', venue: 'Palladium' },
      ]),
    )
    window.location.hash = '#/'
    render(<App />)
    expect(await screen.findByRole('link', { name: /Two Strangers \(Carry a Cake Across New York\)/ })).toHaveTextContent('Criterion Theatre')
    expect(screen.getByRole('link', { name: /Hello, Dolly!/ })).toHaveTextContent('London Palladium')
    await new Promise((r) => setTimeout(r, 0))
    const st = JSON.parse(localStorage.getItem('encore:settings')!)
    expect(st.supabaseUrl).toBeUndefined()
  })
})
