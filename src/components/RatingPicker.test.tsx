import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import confetti from 'canvas-confetti'
import { RatingPicker } from './RatingPicker'

describe('RatingPicker', () => {
  it('selects a number and 10+, celebrating 10+', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<RatingPicker rating={null} tenPlus={false} onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: '7' }))
    expect(onChange).toHaveBeenLastCalledWith(7, false)
    await userEvent.click(screen.getByRole('radio', { name: /10\+/ }))
    expect(onChange).toHaveBeenLastCalledWith(10, true)
    expect(confetti).toHaveBeenCalled()
    rerender(<RatingPicker rating={10} tenPlus onChange={onChange} />)
    expect(screen.getByRole('radio', { name: /10\+/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '10' })).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByText(/Standing ovation!/)).toBeInTheDocument()
  })
})

describe('RatingPicker half points', () => {
  it('adds and removes half a point', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<RatingPicker rating={null} tenPlus={false} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Add half a point' })).toBeDisabled()
    rerender(<RatingPicker rating={7} tenPlus={false} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add half a point' }))
    expect(onChange).toHaveBeenLastCalledWith(7.5, false)
    rerender(<RatingPicker rating={7.5} tenPlus={false} onChange={onChange} />)
    expect(screen.getByRole('radio', { name: '7½' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(screen.getByRole('radio', { name: '8' }))
    expect(onChange).toHaveBeenLastCalledWith(8.5, false)
    await userEvent.click(screen.getByRole('radio', { name: '10' }))
    expect(onChange).toHaveBeenLastCalledWith(10, false)
    await userEvent.click(screen.getByRole('button', { name: 'Add half a point' }))
    expect(onChange).toHaveBeenLastCalledWith(7, false)
    rerender(<RatingPicker rating={10} tenPlus={false} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Add half a point' })).toBeDisabled()
  })
})
