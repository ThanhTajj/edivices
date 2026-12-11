import React from 'react'
import { configureStore } from '@reduxjs/toolkit'
import { fireEvent, render, screen } from '@testing-library/react'
import { Provider, useDispatch } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AdminGuard from './routes/AdminGuard'
import userReducer, { updateUser } from './redux/slides/userSlide'

const DowngradeButton = () => {
  const dispatch = useDispatch()
  return (
    <button onClick={() => dispatch(updateUser({ _id: 'same-id', isAdmin: false }))}>
      Downgrade account
    </button>
  )
}

test('leaves the Admin route immediately when the same account is downgraded', async () => {
  const store = configureStore({
    reducer: { user: userReducer },
    preloadedState: {
      user: userReducer(undefined, updateUser({
        _id: 'same-id',
        access_token: 'access',
        isAdmin: true
      }))
    }
  })

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/system/admin']}>
        <DowngradeButton />
        <Routes>
          <Route
            path="/system/admin"
            element={<AdminGuard><div>Admin content</div></AdminGuard>}
          />
          <Route path="/" element={<div>Home page</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  )

  expect(screen.getByText('Admin content')).toBeInTheDocument()
  fireEvent.click(screen.getByText('Downgrade account'))

  expect(await screen.findByText('Home page')).toBeInTheDocument()
  expect(screen.queryByText('Admin content')).not.toBeInTheDocument()
})
