import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import ProductSection from './ProductSection'

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useNavigate: () => jest.fn()
}))

jest.mock('../CardComponent/CardComponent', () => {
    const React = require('react')
    return ({ name }) => <div data-testid="product-card">{name}</div>
})

const createProduct = (type, id) => ({
    _id: id,
    type,
    name: `Product ${id}`
})

describe('ProductSection Product Type header', () => {
    test('uses the consistent Product Type icon and color', () => {
        const type = {
            _id: 'type-1',
            type: 'Laptop',
            iconUrl: 'https://example.com/laptop.png',
            color: '#aabbcc'
        }

        render(
            <ProductSection
                title="Laptop"
                products={[createProduct(type, '1'), createProduct({ ...type }, '2')]}
            />
        )

        expect(screen.getByTestId('product-type-icon')).toHaveStyle({
            backgroundColor: '#aabbcc'
        })
        expect(screen.getByTestId('product-type-image')).toHaveAttribute(
            'src',
            'https://example.com/laptop.png'
        )
    })

    test('falls back to the default icon when the uploaded image fails to load', () => {
        render(
            <ProductSection
                title="Laptop"
                products={[createProduct({
                    _id: 'type-1',
                    type: 'Laptop',
                    iconUrl: 'https://example.com/missing.png',
                    color: '#aabbcc'
                }, '1')]}
            />
        )

        fireEvent.error(screen.getByTestId('product-type-image'))

        expect(screen.queryByTestId('product-type-image')).not.toBeInTheDocument()
        expect(screen.getByTestId('product-type-icon').querySelector('svg')).toBeInTheDocument()
    })

    test('uses defaults when Product Type data is missing, invalid, or inconsistent', () => {
        const firstType = {
            _id: 'type-1',
            type: 'Laptop',
            iconUrl: 'not a valid URL',
            color: 'not-a-color'
        }

        const { rerender } = render(
            <ProductSection title="Laptop" products={[createProduct(firstType, '1')]} />
        )

        expect(screen.getByTestId('product-type-icon')).toHaveStyle({
            backgroundColor: '#f1f5f9'
        })
        expect(screen.queryByTestId('product-type-image')).not.toBeInTheDocument()
        expect(screen.getByTestId('product-type-icon').querySelector('svg')).toBeInTheDocument()

        rerender(
            <ProductSection
                title="Laptop"
                products={[
                    createProduct(firstType, '1'),
                    createProduct({
                        ...firstType,
                        _id: 'type-2',
                        iconUrl: 'https://example.com/other.png',
                        color: '#112233'
                    }, '2')
                ]}
            />
        )

        expect(screen.queryByTestId('product-type-image')).not.toBeInTheDocument()
        expect(screen.getByTestId('product-type-icon')).toHaveStyle({
            backgroundColor: '#f1f5f9'
        })

        rerender(
            <ProductSection
                title="Laptop"
                products={[createProduct(null, '1'), createProduct(undefined, '2')]}
            />
        )

        expect(screen.queryAllByTestId('product-card')).toHaveLength(2)
        expect(screen.queryByTestId('product-type-image')).not.toBeInTheDocument()
        expect(screen.getByTestId('product-type-icon').querySelector('svg')).toBeInTheDocument()
    })

    test('does not render a section for an empty product list', () => {
        const { container } = render(<ProductSection title="Laptop" products={[]} />)

        expect(container.firstChild).toBeNull()
    })
})
