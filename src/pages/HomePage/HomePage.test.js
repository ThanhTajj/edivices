import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import HomePage from './HomePage'

jest.mock('@tanstack/react-query', () => ({
    useQuery: jest.fn()
}))

jest.mock('../../components/SliderComponent/SliderComponent', () => () => (
    <div data-testid="homepage-slider" />
))

const productType = {
    _id: 'type-1',
    type: 'Laptop',
    iconUrl: 'https://res.cloudinary.com/example/laptop.png',
    color: '#aabbcc'
}

describe('HomePage Product Type categories', () => {
    beforeEach(() => {
        useQuery.mockImplementation((options) => {
            const queryKey = Array.isArray(options) ? options : options.queryKey

            if (queryKey[0] === 'products') {
                return { isLoading: false, data: { data: [] } }
            }
            if (queryKey[0] === 'type-sort-setting') {
                return { data: { value: 'manual' } }
            }
            if (queryKey[0] === 'product-types') {
                return { data: { data: [productType] } }
            }

            return { data: undefined }
        })
    })

    test('passes Product Type records through to the category row', () => {
        render(
            <MemoryRouter>
                <HomePage />
            </MemoryRouter>
        )

        expect(screen.getByText('Laptop')).toBeInTheDocument()
        expect(screen.getByTestId('product-type-image')).toHaveAttribute(
            'src',
            productType.iconUrl
        )
        expect(screen.getByTestId('type-product-icon')).toHaveStyle({
            backgroundColor: productType.color
        })
    })
})
