import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SearchResultComponent from './SearchResultComponent'
import * as ProductService from '../../services/ProductService'

jest.mock('../../services/ProductService', () => ({
  searchProduct: jest.fn()
}))

test('shows the backend validation message when search returns HTTP 400', async () => {
  ProductService.searchProduct.mockRejectedValue({
    response: {
      status: 400,
      data: { message: 'Keyword must be at most 100 characters' }
    }
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <SearchResultComponent keyword="phone" onClose={() => {}} />
      </MemoryRouter>
    </QueryClientProvider>
  )

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Keyword must be at most 100 characters'
  )
})
