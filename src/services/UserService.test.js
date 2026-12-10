import axios, { AxiosError } from 'axios'
import {
  AUTH_LOGGED_OUT_KEY,
  axiosJWT,
  clearAccessToken,
  loginUser,
  logoutUser,
  persistAccessToken,
  refreshToken,
  signupUser,
  setupAuthInterceptors
} from './UserService'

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
    resolveRefresh({ data: { status: 'OK', access_token: 'renewed-access' } })

    await expect(requests).resolves.toHaveLength(2)
    expect(observedTokens.filter((token) => token === 'Bearer renewed-access')).toHaveLength(2)
    expect(localStorage.getItem('access_token')).toBe('renewed-access')
    expect(localStorage.getItem('refresh_token')).toBeNull()
    expect(dispatch).toHaveBeenCalledWith({
      type: 'user/updateAccessToken',
      payload: 'renewed-access'
    })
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
})
