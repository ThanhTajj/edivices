import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { configureStore } from '@reduxjs/toolkit'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import * as UserService from '../../services/UserService'
import SignInPage from './SignInPage'

jest.mock('../../services/UserService', () => ({
  loginUser: jest.fn(),
  persistAccessToken: jest.fn(),
  clearAccessToken: jest.fn(),
  getDetailsUser: jest.fn()
}))

const renderSignInPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        retry: 3,
        retryDelay: 0
      }
    }
  })
  const store = configureStore({
    reducer: (state = {}) => state
  })

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <SignInPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>
  )

  return queryClient
}

const submitCredentials = () => {
  fireEvent.change(screen.getByPlaceholderText('abc@gmail.com'), {
    target: { value: 'person@example.com' }
  })
  fireEvent.change(screen.getByPlaceholderText('password'), {
    target: { value: 'correct horse battery staple' }
  })
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }))
}

describe('SignInPage login failures', () => {
  afterEach(() => {
    cleanup()
    jest.clearAllMocks()
  })

  test('shows a generic message for invalid credentials without clearing inputs', async () => {
    UserService.loginUser.mockResolvedValue({
      status: 'ERR',
      message: 'The user is not defined'
    })
    renderSignInPage()

    submitCredentials()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.'
    )
    expect(screen.getByRole('alert')).not.toHaveTextContent('The user is not defined')
    expect(screen.getByPlaceholderText('abc@gmail.com')).toHaveValue('person@example.com')
    expect(screen.getByPlaceholderText('password')).toHaveValue('correct horse battery staple')
  })

  test('shows a generic rate-limit message and does not retry the login request', async () => {
    const error = new Error('Too many requests')
    error.response = {
      status: 429,
      data: { message: 'private server detail' }
    }
    UserService.loginUser.mockRejectedValue(error)
    renderSignInPage()

    submitCredentials()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.'
    )
    expect(screen.getByRole('alert')).not.toHaveTextContent('private server detail')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(UserService.loginUser).toHaveBeenCalledTimes(1)
  })

  test('shows a server error message without exposing response details', async () => {
    const error = new Error('Server error')
    error.response = {
      status: 503,
      data: { message: 'private server detail' }
    }
    UserService.loginUser.mockRejectedValue(error)
    renderSignInPage()

    submitCredentials()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.'
    )
    expect(screen.getByRole('alert')).not.toHaveTextContent('private server detail')
  })

  test('shows a network error message', async () => {
    UserService.loginUser.mockRejectedValue(new Error('Network Error'))
    renderSignInPage()

    submitCredentials()

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.'
      )
    })
  })
})
