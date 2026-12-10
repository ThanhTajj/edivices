import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TypeProduct from './TypeProduct'

const renderTypeProduct = (name) => render(
    <MemoryRouter>
        <TypeProduct name={name} />
    </MemoryRouter>
)

describe('TypeProduct', () => {
    test('renders the uploaded icon and configured color', () => {
        renderTypeProduct({
            _id: 'type-1',
            type: 'Laptop',
            iconUrl: 'https://res.cloudinary.com/example/laptop.png',
            color: '#aabbcc'
        })

        expect(screen.getByTestId('product-type-image')).toHaveAttribute(
            'src',
            'https://res.cloudinary.com/example/laptop.png'
        )
        expect(screen.getByTestId('type-product-icon')).toHaveStyle({
            backgroundColor: '#aabbcc'
        })
    })

    test('uses the category fallback for an unavailable icon and invalid color', () => {
        renderTypeProduct({
            type: 'Laptop',
            iconUrl: 'not a valid URL',
            color: 'not-a-color'
        })

        expect(screen.queryByTestId('product-type-image')).not.toBeInTheDocument()
        expect(screen.getByTestId('type-product-icon').querySelector('svg')).toBeInTheDocument()
        expect(screen.getByTestId('type-product-icon')).toHaveStyle({
            backgroundColor: '#f1f5f9'
        })
    })

    test('falls back when the icon URL cannot be loaded or is missing', () => {
        const { rerender } = renderTypeProduct({
            type: 'Laptop',
            iconUrl: 'https://res.cloudinary.com/example/missing.png',
            color: '#112233'
        })

        fireEvent.error(screen.getByTestId('product-type-image'))
        expect(screen.queryByTestId('product-type-image')).not.toBeInTheDocument()
        expect(screen.getByTestId('type-product-icon').querySelector('svg')).toBeInTheDocument()

        rerender(
            <MemoryRouter>
                <TypeProduct name={{ type: 'Laptop', color: '#112233' }} />
            </MemoryRouter>
        )

        expect(screen.queryByTestId('product-type-image')).not.toBeInTheDocument()
        expect(screen.getByTestId('type-product-icon').querySelector('svg')).toBeInTheDocument()
    })
})
