import axios from "axios"
import { resetUser, updateAccessToken } from "../redux/slides/userSlide"

export const axiosJWT = axios.create()
export const AUTH_LOGGED_OUT_KEY = 'auth_logged_out'

let refreshPromise = null
let authSessionVersion = 0

export const persistAccessToken = (accessToken) => {
    authSessionVersion += 1
    localStorage.removeItem(AUTH_LOGGED_OUT_KEY)
    localStorage.setItem('access_token', accessToken)
}

export const clearAccessToken = () => {
    authSessionVersion += 1
    localStorage.removeItem('access_token')
    localStorage.setItem(AUTH_LOGGED_OUT_KEY, 'true')
    delete axiosJWT.defaults.headers.common.token
    delete axiosJWT.defaults.headers.common.Authorization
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

export const setupAuthInterceptors = (dispatch, onRefreshFailure) => {
    const requestInterceptorId = axiosJWT.interceptors.request.use((config) => {
        return setRequestAccessToken(config, localStorage.getItem('access_token'))
    })

    const responseInterceptorId = axiosJWT.interceptors.response.use(
        (response) => response,
        async (error) => {
            const config = error.config
            if (error.response?.status !== 401 || !config || config._authRetry) {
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
                refreshPromise = refreshToken()
                    .then((response) => {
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

export const getDetailsUser = async (id, access_token) => {
    const res = await axiosJWT.get(`${process.env.REACT_APP_API_URL}/user/get-details/${id}`, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    },)
    return res.data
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