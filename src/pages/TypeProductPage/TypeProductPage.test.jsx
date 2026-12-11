import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import TypeProductPage from './TypeProductPage'
import * as ProductService from '../../services/ProductService'

jest.mock('../../services/ProductService', () => ({
  getAllTypeProduct: jest.fn(),
  getProductType: jest.fn(),
  searchProduct: jest.fn()
}))

jest.mock('../../components/LoadingComponent/Loading', () => ({ children }) => children)
jest.mock('../../components/NavBarComponent/NavBarComponent', () => () => null)
jest.mock('../../components/TypeProduct/TypeProduct', () => () => null)
jest.mock('../../components/CardComponent/CardComponent', () => () => null)
jest.mock('antd', () => {
  const React = require('react')
  const createLayout = (tag) => ({ children, ...props }) =>
    React.createElement(tag, props, children)

  return {
    Col: createLayout('div'),
    Pagination: () => null,
    Row: createLayout('div')
  }
})

test('displays a backend HTTP 400 message on the search results page', async () => {
  ProductService.getAllTypeProduct.mockResolvedValue({ status: 'OK', data: [] })
  ProductService.searchProduct.mockRejectedValue({
    response: {
      status: 400,
      data: { message: 'Keyword must be at most 100 characters' }
    }
  })

  render(
    <MemoryRouter initialEntries={['/product/search?keyword=phone']}>
      <Routes>
        <Route path="/product/search" element={<TypeProductPage />} />
      </Routes>
    </MemoryRouter>
  )

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Keyword must be at most 100 characters'
  )
})
