import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import SearchBoxComponent from './SearchBoxComponent'

jest.mock('./SearchResultComponent', () => () => null)

const LocationDisplay = () => {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}{location.search}</div>
}

test('encodes a valid keyword in the search URL', () => {
  render(
    <MemoryRouter>
      <SearchBoxComponent />
      <LocationDisplay />
    </MemoryRouter>
  )

  fireEvent.change(screen.getByPlaceholderText('Tìm sản phẩm...'), {
    target: { value: '.* & # phone' }
  })
  fireEvent.click(screen.getByRole('button'))

  expect(screen.getByTestId('location').textContent).toBe(
    '/product/search?keyword=.*+%26+%23+phone'
  )
})

test('shows an error and does not navigate for an oversized keyword', () => {
  render(
    <MemoryRouter>
      <SearchBoxComponent />
      <LocationDisplay />
    </MemoryRouter>
  )

  fireEvent.change(screen.getByPlaceholderText('Tìm sản phẩm...'), {
    target: { value: 'x'.repeat(101) }
  })

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Từ khóa tìm kiếm không được vượt quá 100 ký tự'
  )
  fireEvent.click(screen.getByRole('button'))
  expect(screen.getByTestId('location').textContent).toBe('/')
})
