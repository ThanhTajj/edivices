import axios from "axios"
import jwtDecode from "jwt-decode"
import {
    resetUser,
    updateAccessToken,
    updateUser as updateUserAction
} from "../redux/slides/userSlide"

export const axiosJWT = axios.create()
export const AUTH_LOGGED_OUT_KEY = 'auth_logged_out'
export const AUTH_SESSION_CHANGED_KEY = 'auth_session_changed'

let refreshPromise = null
let sessionRevalidationPromise = null
let sessionRevalidationToken = null
let authSessionVersion = 0

const broadcastSessionChange = () => {
    localStorage.setItem(AUTH_SESSION_CHANGED_KEY, `${Date.now()}-${Math.random()}`)
}

export const persistAccessToken = (accessToken) => {
    authSessionVersion += 1
    localStorage.removeItem(AUTH_LOGGED_OUT_KEY)
    localStorage.setItem('access_token', accessToken)
    broadcastSessionChange()
}

export const clearAccessToken = () => {
    clearLocalAccessToken()
    localStorage.setItem(AUTH_LOGGED_OUT_KEY, 'true')
}

export const clearLocalAccessToken = () => {
    authSessionVersion += 1
    localStorage.removeItem('access_token')
    delete axiosJWT.defaults.headers.common.token
    delete axiosJWT.defaults.headers.common.Authorization
}

export const setupLogoutStorageListener = (onLogout) => {
    const handleStorage = (event) => {
        if (event.key !== AUTH_LOGGED_OUT_KEY || event.newValue !== 'true') {
            return
        }

        clearLocalAccessToken()
        onLogout()
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
}

export const setupSessionChangeStorageListener = (onSessionChange) => {
    const handleStorage = (event) => {
        if (event.key !== AUTH_SESSION_CHANGED_KEY || !event.newValue) {
            return
        }

        onSessionChange()
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
}

export const notifySessionChange = broadcastSessionChange

const refreshTokenWithSessionLock = () => {
    const requestRefresh = () => {
        if (localStorage.getItem(AUTH_LOGGED_OUT_KEY) === 'true') {
            return Promise.reject(new Error('The session has ended'))
        }
        return refreshToken()
    }

    if (navigator.locks?.request) {
        return navigator.locks.request('edivices-refresh-token', requestRefresh)
    }
    return requestRefresh()
}

const setRequestAccessToken = (config, accessToken) => {
    config.headers = config.headers || {}
    const bearerToken = accessToken ? `Bearer ${accessToken}` : null

    if (typeof config.headers.set === 'function') {
        if (bearerToken) {
            config.headers.set('token', bearerToken)
            if (config.headers.has('Authorization')) {
                config.headers.set('Authorization', bearerToken)
            }
        } else {
            config.headers.delete('token')
            config.headers.delete('Authorization')
        }
        return config
    }

    if (bearerToken) {
        config.headers.token = bearerToken
        if (config.headers.Authorization) {
            config.headers.Authorization = bearerToken
        }
    } else {
        delete config.headers.token
        delete config.headers.Authorization
    }
    return config
}

const revalidateSession = async (accessToken) => {
    if (!sessionRevalidationPromise || sessionRevalidationToken !== accessToken) {
        sessionRevalidationToken = accessToken
        const request = getCurrentUserDetails(accessToken)
        sessionRevalidationPromise = request.finally(() => {
            if (sessionRevalidationPromise === request || sessionRevalidationToken === accessToken) {
                sessionRevalidationPromise = null
                sessionRevalidationToken = null
            }
        })
    }
    return sessionRevalidationPromise
}

export const setupAuthInterceptors = (
    dispatch,
    onRefreshFailure,
    {
        getCurrentUser = () => null,
        onUserRevalidated,
        onRevalidationFailure
    } = {}
) => {
    const applyRevalidatedUser = async (accessToken, source) => {
        const latestUser = await revalidateSession(accessToken)
        const currentUser = getCurrentUser()

        if (onUserRevalidated) {
            await onUserRevalidated(latestUser, accessToken, {
                currentUser,
                source
            })
        } else {
            dispatch(updateUserAction({ ...latestUser, access_token: accessToken }))
        }
        return latestUser
    }

    const requestInterceptorId = axiosJWT.interceptors.request.use((config) => {
        return setRequestAccessToken(config, localStorage.getItem('access_token'))
    })

    const responseInterceptorId = axiosJWT.interceptors.response.use(
        (response) => response,
        async (error) => {
            const config = error.config
            if (
                error.response?.status === 403
                && config
                && !config._skipRoleRevalidation
                && getCurrentUser()?.isAdmin
            ) {
                try {
                    const accessToken = localStorage.getItem('access_token')
                    if (!accessToken) {
                        throw new Error('Cannot revalidate the session without an access token')
                    }
                    await applyRevalidatedUser(accessToken, 'forbidden')
                } catch (revalidationError) {
                    if (onRevalidationFailure) {
                        await onRevalidationFailure(revalidationError)
                    } else {
                        throw revalidationError
                    }
                }
                return Promise.reject(error)
            }

            if (error.response?.status !== 401 || !config || config._authRetry) {
                return Promise.reject(error)
            }
            if (localStorage.getItem(AUTH_LOGGED_OUT_KEY) === 'true') {
                return Promise.reject(error)
            }

            const latestAccessToken = localStorage.getItem('access_token')
            const requestAccessToken = config.headers?.token
            if (
                latestAccessToken
                && requestAccessToken
                && requestAccessToken !== `Bearer ${latestAccessToken}`
            ) {
                config._authRetry = true
                return axiosJWT(setRequestAccessToken(config, latestAccessToken))
            }

            config._authRetry = true
            const requestSessionVersion = authSessionVersion
            if (!refreshPromise) {
                refreshPromise = refreshTokenWithSessionLock()
                    .then(async (response) => {
                        if (
                            requestSessionVersion !== authSessionVersion
                            || localStorage.getItem(AUTH_LOGGED_OUT_KEY) === 'true'
                        ) {
                            throw new Error('The session ended before refresh completed')
                        }
                        if (!response?.access_token) {
                            throw new Error('Refresh response did not contain an access token')
                        }

                        localStorage.setItem('access_token', response.access_token)
                        dispatch(updateAccessToken(response.access_token))
                        await applyRevalidatedUser(response.access_token, 'refresh')
                        return response.access_token
                    })
                    .catch((refreshError) => {
                        clearAccessToken()
                        dispatch(resetUser())
                        onRefreshFailure?.()
                        throw refreshError
                    })
                    .finally(() => {
                        refreshPromise = null
                    })
            }

            try {
                const refreshedAccessToken = await refreshPromise
                return axiosJWT(setRequestAccessToken(config, refreshedAccessToken))
            } catch (refreshError) {
                return Promise.reject(refreshError)
            }
        }
    )

    return () => {
        axiosJWT.interceptors.request.eject(requestInterceptorId)
        axiosJWT.interceptors.response.eject(responseInterceptorId)
    }
}

export const loginUser = async (data) => {
    const res = await axios.post(`${process.env.REACT_APP_API_URL}/user/sign-in`, data, {
        withCredentials: true
    })
    return res.data
}

export const signupUser = async (data) => {
    const res = await axios.post(`${process.env.REACT_APP_API_URL}/user/sign-up`, data, {
        withCredentials: true
    })
    return res.data
}

export const getDetailsUser = async (id, access_token, { skipAuthRefresh = false } = {}) => {
    const res = await axiosJWT.get(
        `${process.env.REACT_APP_API_URL}/user/get-details/${id}`,
        {
            headers: {
                token: `Bearer ${access_token}`,
            },
            ...(skipAuthRefresh ? { _authRetry: true, _skipRoleRevalidation: true } : {})
        }
    )
    return res.data
}

export const getCurrentUserDetails = async (accessToken) => {
    let claims
    try {
        claims = jwtDecode(accessToken)
    } catch {
        throw new Error('Cannot revalidate a session with an invalid access token')
    }

    if (!claims?.id) {
        throw new Error('Cannot revalidate a session without a user ID')
    }

    const response = await getDetailsUser(claims.id, accessToken, { skipAuthRefresh: true })
    if (response?.status !== 'OK' || !response?.data?._id) {
        throw new Error('The backend did not return the current user details')
    }
    return response.data
}

export const deleteUser = async (id, access_token) => {
    const res = await axiosJWT.delete(`${process.env.REACT_APP_API_URL}/user/delete-user/${id}`, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const getAllUser = async (access_token) => {
    const res = await axiosJWT.get(`${process.env.REACT_APP_API_URL}/user/getAll`, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    },)
    return res.data
}

export const refreshToken = async () => {
    const res = await axios.post(`${process.env.REACT_APP_API_URL}/user/refresh-token`, {}, {
        withCredentials: true
    })
    return res.data
}

export const logoutUser = async () => {
    const res = await axios.post(`${process.env.REACT_APP_API_URL}/user/log-out`, {}, {
        withCredentials: true
    })
    return res.data
}

export const updateUser = async (id, data, access_token) => {
    const res = await axiosJWT.put(`${process.env.REACT_APP_API_URL}/user/update-user/${id}`, data, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const deleteManyUser = async (data, access_token) => {
    const res = await axiosJWT.post(`${process.env.REACT_APP_API_URL}/user/delete-many`, data, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}