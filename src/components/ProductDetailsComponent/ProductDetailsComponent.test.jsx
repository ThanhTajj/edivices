import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useQuery } from '@tanstack/react-query'
import * as ProductService from '../../services/ProductService'
import * as message from '../Message/Message'
import ProductDetailsComponent from './ProductDetailsComponent'

jest.mock('antd', () => {
    const React = require('react')
    const Container = ({ children }) => React.createElement('div', null, children)

    return {
        Button: ({ children, disabled, onClick }) =>
            React.createElement('button', { disabled, onClick }, children),
        Col: Container,
        Image: ({ alt, src }) => React.createElement('img', { alt, src }),
        Input: {
            TextArea: (props) => React.createElement('textarea', props)
        },
        InputNumber: (props) => React.createElement('input', { ...props, defaultValue: undefined }),
        Modal: { confirm: jest.fn() },
        Rate: ({ disabled, value }) => React.createElement('span', {
            'data-testid': disabled ? 'displayed-review-rating' : 'rating-input',
            'data-value': value
        }),
        Row: Container
    }
})

jest.mock('@tanstack/react-query', () => ({
    useQuery: jest.fn()
}))

jest.mock('react-redux', () => ({
    useDispatch: () => jest.fn(),
    useSelector: (selector) => selector({
        user: { id: 'user-1', access_token: 'access-token' },
        order: { orderItems: [] }
    })
}))

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useLocation: () => ({ pathname: '/products/product-1' }),
    useNavigate: () => jest.fn()
}))

jest.mock('../../services/ProductService', () => ({
    deleteReview: jest.fn(),
    getAllProduct: jest.fn(),
    getDetailsProduct: jest.fn(),
    getProductType: jest.fn(),
    rateProduct: jest.fn()
}))

jest.mock('../../hooks/useMutationHook', () => ({
    useMutationHooks: (mutationFn) => ({
        mutate: (variables, callbacks = {}) => {
            Promise.resolve()
                .then(() => mutationFn(variables))
                .then((data) => callbacks.onSuccess?.(data))
                .catch((error) => callbacks.onError?.(error))
        }
    })
}))

jest.mock('../Message/Message', () => ({
    error: jest.fn(),
    success: jest.fn(),
    warning: jest.fn()
}))

jest.mock('../LoadingComponent/Loading', () => ({ children }) => children)
jest.mock('../ButtonComponent/ButtonComponent', () => ({ onClick, textButton }) =>
    <button onClick={onClick}>{textButton}</button>
)
jest.mock('../CardComponent/CardComponent', () => () => null)

const productDetails = {
    _id: 'product-1',
    name: 'Test product',
    price: 100,
    rating: 4,
    countInStock: 5,
    type: { _id: 'type-1' },
    ratedUsers: [{
        _id: 'review-1',
        user: { _id: 'user-1', name: 'Reviewer' },
        rating: 4,
        comment: 'Original review'
    }]
}

const renderProductDetails = () => render(
    <ProductDetailsComponent idProduct="product-1" />
)

describe('ProductDetailsComponent review deletion', () => {
    let refetchProduct

    beforeEach(() => {
        jest.clearAllMocks()
        refetchProduct = jest.fn()
        useQuery.mockImplementation((queryKey) => {
            const key = Array.isArray(queryKey) ? queryKey[0] : queryKey.queryKey?.[0]
            if (key === 'product-details') {
                return { data: productDetails, isLoading: false, refetch: refetchProduct }
            }
            if (key === 'user-orders-check') {
                return {
                    data: {
                        data: [{
                            status: 'DELIVERED',
                            orderItems: [{ product: 'product-1' }]
                        }]
                    }
                }
            }
            return { data: [] }
        })
    })

    test('successful API deletion shows success, clears the form, and refetches', async () => {
        ProductService.deleteReview.mockResolvedValue({ status: 'OK' })
        renderProductDetails()

        const deleteButton = await screen.findByRole('button', { name: 'Xoá đánh giá' })
        await screen.findByDisplayValue('Original review')
        fireEvent.click(deleteButton)

        await waitFor(() => expect(message.success).toHaveBeenCalledWith('Đã xoá đánh giá'))

        expect(ProductService.deleteReview).toHaveBeenCalledWith(
            'product-1',
            'review-1',
            'access-token'
        )
        expect(message.error).not.toHaveBeenCalled()
        expect(screen.getByPlaceholderText('Viết nhận xét của bạn...')).toHaveValue('')
        expect(screen.getByTestId('rating-input')).toHaveAttribute('data-value', '0')
        expect(refetchProduct).toHaveBeenCalledTimes(1)
    })

    test('API rejection shows an error without success or clearing the form', async () => {
        ProductService.deleteReview.mockRejectedValue(new Error('Network failure'))
        renderProductDetails()

        fireEvent.click(await screen.findByRole('button', { name: 'Xoá đánh giá' }))
        await waitFor(() => expect(message.error).toHaveBeenCalledWith('Xoá đánh giá thất bại'))

        expect(message.success).not.toHaveBeenCalled()
        expect(screen.getByPlaceholderText('Viết nhận xét của bạn...')).toHaveValue('Original review')
        expect(screen.getByTestId('rating-input')).toHaveAttribute('data-value', '4')
        expect(refetchProduct).not.toHaveBeenCalled()
    })

    test('HTTP 200 with ERR status is treated as failure without resetting state', async () => {
        ProductService.deleteReview.mockResolvedValue({
            status: 'ERR',
            message: 'Review not found'
        })
        renderProductDetails()

        fireEvent.click(await screen.findByRole('button', { name: 'Xoá đánh giá' }))
        await waitFor(() => expect(message.error).toHaveBeenCalledWith('Review not found'))

        expect(message.success).not.toHaveBeenCalled()
        expect(screen.getByPlaceholderText('Viết nhận xét của bạn...')).toHaveValue('Original review')
        expect(screen.getByTestId('rating-input')).toHaveAttribute('data-value', '4')
        expect(refetchProduct).not.toHaveBeenCalled()
    })
})
