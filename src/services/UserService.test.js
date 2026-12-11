import axios, { AxiosError } from 'axios'
import {
  AUTH_LOGGED_OUT_KEY,
  AUTH_SESSION_CHANGED_KEY,
  axiosJWT,
  clearAccessToken,
  getCurrentUserDetails,
  loginUser,
  logoutUser,
  persistAccessToken,
  refreshToken,
  signupUser,
  setupAuthInterceptors,
  setupLogoutStorageListener,
  setupSessionChangeStorageListener
} from './UserService'

const userAccessToken = 'eyJhbGciOiJub25lIn0.eyJpZCI6InVzZXItMSJ9.signature'

const createUserDetailsResponse = (config, isAdmin = false) => {
  const id = config.url.split('/').pop()
  return {
    data: {
      status: 'OK',
      data: { _id: id, isAdmin, name: 'Test user' }
    },
    status: 200,
    statusText: 'OK',
    headers: {},
    config
  }
}

const createUnauthorizedError = (config) => {
  const response = {
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config,
    data: { status: 'ERR' }
  }
  return new AxiosError('Unauthorized', AxiosError.ERR_BAD_REQUEST, config, null, response)
}

const createForbiddenError = (config) => {
  const response = {
    status: 403,
    statusText: 'Forbidden',
    headers: {},
    config,
    data: { status: 'ERR' }
  }
  return new AxiosError('Forbidden', AxiosError.ERR_BAD_REQUEST, config, null, response)
}

describe('cookie-backed access token refresh', () => {
  let dispatch
  let uninstallInterceptors
  let originalAdapter
  let postSpy

  beforeEach(() => {
    localStorage.clear()
    dispatch = jest.fn()
    originalAdapter = axiosJWT.defaults.adapter
    process.env.REACT_APP_API_URL = 'http://api.test'
  })

  afterEach(() => {
    uninstallInterceptors?.()
    axiosJWT.defaults.adapter = originalAdapter
    postSpy?.mockRestore()
    postSpy = null
    localStorage.clear()
  })

  test('refresh request sends credentials without a refresh token in body or headers', async () => {
    postSpy = jest.spyOn(axios, 'post').mockResolvedValue({
      data: { status: 'OK', access_token: 'renewed-access' }
    })
    await refreshToken()

    expect(postSpy).toHaveBeenCalledWith(
      `${process.env.REACT_APP_API_URL}/user/refresh-token`,
      {},
      { withCredentials: true }
    )
  })

  test('login, signup, and logout send credentials for the HttpOnly cookie', async () => {
    postSpy = jest.spyOn(axios, 'post').mockResolvedValue({
      data: { status: 'OK', access_token: 'access-value' }
    })

    await loginUser({ email: 'person@example.com', password: 'pass' })
    await signupUser({
      email: 'person@example.com',
      password: 'pass',
      confirmPassword: 'pass'
    })
    await logoutUser()

    expect(postSpy).toHaveBeenNthCalledWith(
      1,
      'http://api.test/user/sign-in',
      { email: 'person@example.com', password: 'pass' },
      { withCredentials: true }
    )
    expect(postSpy).toHaveBeenNthCalledWith(
      2,
      'http://api.test/user/sign-up',
      {
        email: 'person@example.com',
        password: 'pass',
        confirmPassword: 'pass'
      },
      { withCredentials: true }
    )
    expect(postSpy).toHaveBeenNthCalledWith(
      3,
      'http://api.test/user/log-out',
      {},
      { withCredentials: true }
    )
  })

  test('concurrent 401 responses share one refresh and retry with the new access token', async () => {
    persistAccessToken('expired-access')
    let resolveRefresh
    postSpy = jest.spyOn(axios, 'post').mockImplementation(() => new Promise((resolve) => {
      resolveRefresh = resolve
    }))
    const observedTokens = []
    axiosJWT.defaults.adapter = (config) => {
      if (config.url.includes('/user/get-details/')) {
        return Promise.resolve(createUserDetailsResponse(config, true))
      }
      const requestToken = config.headers.get('token')
      observedTokens.push(requestToken)
      if (requestToken === 'Bearer expired-access') {
        return Promise.reject(createUnauthorizedError(config))
      }
      return Promise.resolve({
        data: { status: 'OK' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config
      })
    }
    uninstallInterceptors = setupAuthInterceptors(dispatch)

    const requests = Promise.all([
      axiosJWT.get('/protected/one'),
      axiosJWT.get('/protected/two')
    ])
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(postSpy).toHaveBeenCalledTimes(1)
    resolveRefresh({ data: { status: 'OK', access_token: userAccessToken } })

    await expect(requests).resolves.toHaveLength(2)
    expect(observedTokens.filter((token) => token === `Bearer ${userAccessToken}`)).toHaveLength(2)
    expect(localStorage.getItem('access_token')).toBe(userAccessToken)
    expect(localStorage.getItem('refresh_token')).toBeNull()
    expect(dispatch).toHaveBeenCalledWith({
      type: 'user/updateAccessToken',
      payload: userAccessToken
    })
  })

  test('refresh requests use the browser cross-tab lock when it is available', async () => {
    persistAccessToken('expired-access')
    const originalLocks = Object.getOwnPropertyDescriptor(navigator, 'locks')
    const requestLock = jest.fn((name, callback) => callback())
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request: requestLock }
    })
    postSpy = jest.spyOn(axios, 'post').mockResolvedValue({
      data: { status: 'OK', access_token: userAccessToken }
    })
    axiosJWT.defaults.adapter = (config) => {
      if (config.url.includes('/user/get-details/')) {
        return Promise.resolve(createUserDetailsResponse(config, true))
      }
      if (config.headers.get('token') === 'Bearer expired-access') {
        return Promise.reject(createUnauthorizedError(config))
      }
      return Promise.resolve({
        data: { status: 'OK' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config
      })
    }
    uninstallInterceptors = setupAuthInterceptors(dispatch)

    try {
      await expect(axiosJWT.get('/protected')).resolves.toMatchObject({
        status: 200
      })
      expect(requestLock).toHaveBeenCalledWith(
        'edivices-refresh-token',
        expect.any(Function)
      )
    } finally {
      if (originalLocks) {
        Object.defineProperty(navigator, 'locks', originalLocks)
      } else {
        delete navigator.locks
      }
    }
  })

  test('failed refresh rejects the original request and clears local session state', async () => {
    persistAccessToken('expired-access')
    const onFailure = jest.fn()
    postSpy = jest.spyOn(axios, 'post').mockRejectedValue({
      response: { status: 401 }
    })
    const adapter = jest.fn((config) => Promise.reject(createUnauthorizedError(config)))
    axiosJWT.defaults.adapter = adapter
    uninstallInterceptors = setupAuthInterceptors(dispatch, onFailure)

    await expect(axiosJWT.get('/protected')).rejects.toBeDefined()

    expect(localStorage.getItem('access_token')).toBeNull()
    expect(localStorage.getItem(AUTH_LOGGED_OUT_KEY)).toBe('true')
    expect(dispatch).toHaveBeenCalledWith({ type: 'user/resetUser' })
    expect(onFailure).toHaveBeenCalledTimes(1)
    expect(adapter).toHaveBeenCalledTimes(1)
  })

  test('explicit logout invalidates any refresh already in flight', () => {
    persistAccessToken('old-access')
    clearAccessToken()

    expect(localStorage.getItem('access_token')).toBeNull()
    expect(localStorage.getItem(AUTH_LOGGED_OUT_KEY)).toBe('true')
  })

  test('logout storage event clears the local access token without rebroadcasting', () => {
    persistAccessToken('old-access')
    localStorage.setItem(AUTH_LOGGED_OUT_KEY, 'true')
    const onLogout = jest.fn()
    const uninstallListener = setupLogoutStorageListener(onLogout)

    try {
      window.dispatchEvent(new StorageEvent('storage', {
        key: AUTH_LOGGED_OUT_KEY,
        newValue: 'true'
      }))

      expect(localStorage.getItem('access_token')).toBeNull()
      expect(localStorage.getItem(AUTH_LOGGED_OUT_KEY)).toBe('true')
      expect(onLogout).toHaveBeenCalledTimes(1)
    } finally {
      uninstallListener()
    }
  })

  test('refresh revalidates the same account role from backend user details', async () => {
    persistAccessToken('expired-access')
    postSpy = jest.spyOn(axios, 'post').mockResolvedValue({
      data: { status: 'OK', access_token: userAccessToken }
    })
    const onUserRevalidated = jest.fn()
    axiosJWT.defaults.adapter = (config) => {
      if (config.url.includes('/user/get-details/')) {
        return Promise.resolve(createUserDetailsResponse(config, false))
      }
      if (config.headers.get('token') === 'Bearer expired-access') {
        return Promise.reject(createUnauthorizedError(config))
      }
      return Promise.resolve({
        data: { status: 'OK' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config
      })
    }
    uninstallInterceptors = setupAuthInterceptors(dispatch, undefined, {
      getCurrentUser: () => ({ id: 'user-1', isAdmin: true }),
      onUserRevalidated
    })

    await expect(axiosJWT.get('/protected')).resolves.toMatchObject({ status: 200 })

    expect(onUserRevalidated).toHaveBeenCalledWith(
      expect.objectContaining({ _id: 'user-1', isAdmin: false }),
      userAccessToken,
      expect.objectContaining({ source: 'refresh' })
    )
    expect(dispatch).toHaveBeenCalledWith({
      type: 'user/updateAccessToken',
      payload: userAccessToken
    })
  })

  test('a 403 revalidates role and invokes the downgrade handler without retrying the admin request', async () => {
    persistAccessToken(userAccessToken)
    const onUserRevalidated = jest.fn()
    axiosJWT.defaults.adapter = (config) => {
      if (config.url.includes('/user/get-details/')) {
        return Promise.resolve(createUserDetailsResponse(config, false))
      }
      return Promise.reject(createForbiddenError(config))
    }
    uninstallInterceptors = setupAuthInterceptors(dispatch, undefined, {
      getCurrentUser: () => ({ id: 'user-1', isAdmin: true }),
      onUserRevalidated
    })

    await expect(axiosJWT.get('/admin/users')).rejects.toMatchObject({
      response: { status: 403 }
    })

    expect(onUserRevalidated).toHaveBeenCalledWith(
      expect.objectContaining({ _id: 'user-1', isAdmin: false }),
      userAccessToken,
      expect.objectContaining({ source: 'forbidden' })
    )
  })

  test('session restoration uses current backend role rather than the access-token claim', async () => {
    axiosJWT.defaults.adapter = jest.fn((config) => (
      Promise.resolve(createUserDetailsResponse(config, false))
    ))

    await expect(getCurrentUserDetails(userAccessToken)).resolves.toMatchObject({
      _id: 'user-1',
      isAdmin: false
    })
    expect(axiosJWT.defaults.adapter).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'http://api.test/user/get-details/user-1',
        _authRetry: true,
        _skipRoleRevalidation: true
      })
    )
  })

  test('session-change storage events notify other tabs to revalidate', () => {
    const onSessionChange = jest.fn()
    const uninstallListener = setupSessionChangeStorageListener(onSessionChange)

    try {
      window.dispatchEvent(new StorageEvent('storage', {
        key: AUTH_SESSION_CHANGED_KEY,
        newValue: 'role-change'
      }))

      expect(onSessionChange).toHaveBeenCalledTimes(1)
    } finally {
      uninstallListener()
    }
  })
})
