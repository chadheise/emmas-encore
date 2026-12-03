import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

describe('logging a show', () => {
  it('validates, saves, lists in the diary and updates stats', async () => {
    window.location.hash = '#/add'
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Add to diary' }))
    expect(screen.getByText('What did you see?')).toBeInTheDocument()
    expect(screen.getByText('Give it a score')).toBeInTheDocument()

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

    const saved = JSON.parse(localStorage.getItem('satd:visits')!)
    expect(saved[0]).toMatchObject({ title: 'Hamlet', venue: 'The Old Vic', rating: 10, tenPlus: true, pricePaid: 25, priceRetail: 85, people: ['Sophie'] })
  })
})
