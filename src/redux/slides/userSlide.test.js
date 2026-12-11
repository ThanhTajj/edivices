import userReducer, { updateUser } from './userSlide'

test('switching from an admin account to a regular account clears stale admin privileges', () => {
  const adminState = userReducer(undefined, updateUser({
    _id: 'admin-id',
    access_token: 'admin-access',
    isAdmin: true
  }))

  const userState = userReducer(adminState, updateUser({
    _id: 'user-id',
    access_token: 'user-access',
    isAdmin: false
  }))

  expect(userState.id).toBe('user-id')
  expect(userState.access_token).toBe('user-access')
  expect(userState.isAdmin).toBe(false)
})

test('updating the same account after an admin downgrade clears only the stale role', () => {
  const adminState = userReducer(undefined, updateUser({
    _id: 'same-id',
    name: 'Admin user',
    access_token: 'old-access',
    isAdmin: true
  }))

  const downgradedState = userReducer(adminState, updateUser({
    _id: 'same-id',
    access_token: 'current-access',
    isAdmin: false
  }))

  expect(downgradedState.id).toBe('same-id')
  expect(downgradedState.name).toBe('Admin user')
  expect(downgradedState.access_token).toBe('current-access')
  expect(downgradedState.isAdmin).toBe(false)
})
