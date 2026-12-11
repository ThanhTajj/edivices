import React, { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import DefaultComponent from './components/DefaultComponent/DefaultComponent'
import { routes } from './routes'
import { isJsonString } from './utils'
import jwt_decode from "jwt-decode";
import * as UserService from './services/UserService'
import { useDispatch, useSelector } from 'react-redux'
import { resetUser, updateUser } from './redux/slides/userSlide'
import { resetOrder } from './redux/slides/orderSlide'
import Loading from './components/LoadingComponent/Loading'
import ScrollToTop from './components/ScrollToTop/ScrollToTop'
import * as message from './components/Message/Message'
import { purgeAdminQueryCache } from './services/AdminQueryCache'
import AdminGuard from './routes/AdminGuard'

const SessionLifecycle = ({ onRefreshFailure }) => {
  const dispatch = useDispatch()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const user = useSelector((state) => state.user)
  const userRef = useRef(user)

  useEffect(() => {
    userRef.current = user
  }, [user])

  const handleUserRevalidated = useCallback(async (latestUser, accessToken, { broadcast = true } = {}) => {
    const currentUser = userRef.current
    const latestUserId = latestUser?._id || latestUser?.id
    const accountChanged = Boolean(currentUser?.id && latestUserId && currentUser.id !== latestUserId)
    const sameAccount = Boolean(currentUser?.id && latestUserId && currentUser.id === latestUserId)
    const nextIsAdmin = Boolean(latestUser?.isAdmin)
    const roleChanged = sameAccount && currentUser.isAdmin !== nextIsAdmin
    const adminRevoked = sameAccount && currentUser.isAdmin && !nextIsAdmin

    if (accountChanged) {
      queryClient.clear()
      dispatch(resetOrder())
    }

    dispatch(updateUser({ ...latestUser, _id: latestUserId, access_token: accessToken }))
    userRef.current = {
      ...currentUser,
      ...latestUser,
      id: latestUserId || currentUser?.id,
      isAdmin: nextIsAdmin,
      access_token: accessToken
    }

    if (adminRevoked) {
      await purgeAdminQueryCache(queryClient)
      navigate('/', { replace: true })
    }

    if (roleChanged && broadcast) {
      UserService.notifySessionChange()
    }
  }, [dispatch, navigate, queryClient])

  const failClosedOnRoleRevalidation = useCallback(async (error) => {
    const currentUser = userRef.current
    if (currentUser?.isAdmin) {
      dispatch(updateUser({ _id: currentUser.id, isAdmin: false }))
      userRef.current = { ...currentUser, isAdmin: false }
    }
    await purgeAdminQueryCache(queryClient)
    navigate('/', { replace: true })
    message.error(error?.message || 'Không thể xác minh quyền quản trị. Vui lòng thử lại.')
  }, [dispatch, navigate, queryClient])

  const revalidateCurrentSession = useCallback(async () => {
    if (localStorage.getItem(UserService.AUTH_LOGGED_OUT_KEY) === 'true') {
      return
    }
    const accessToken = localStorage.getItem('access_token')
    if (!accessToken) {
      return
    }

    try {
      const latestUser = await UserService.getCurrentUserDetails(accessToken)
      await handleUserRevalidated(latestUser, accessToken, { broadcast: false })
    } catch (error) {
      await failClosedOnRoleRevalidation(error)
    }
  }, [failClosedOnRoleRevalidation, handleUserRevalidated])

  useEffect(() => {
    const uninstallLogoutListener = UserService.setupLogoutStorageListener(() => {
      dispatch(resetUser())
      dispatch(resetOrder())
      queryClient.clear()
      navigate('/sign-in', { replace: true })
    })
    const uninstallSessionListener = UserService.setupSessionChangeStorageListener(revalidateCurrentSession)
    const uninstallInterceptors = UserService.setupAuthInterceptors(dispatch, onRefreshFailure, {
      getCurrentUser: () => userRef.current,
      onUserRevalidated: handleUserRevalidated,
      onRevalidationFailure: failClosedOnRoleRevalidation
    })

    return () => {
      uninstallLogoutListener()
      uninstallSessionListener()
      uninstallInterceptors()
    }
  }, [
    dispatch,
    failClosedOnRoleRevalidation,
    handleUserRevalidated,
    navigate,
    onRefreshFailure,
    queryClient,
    revalidateCurrentSession
  ])

  return null
}

function App() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient()
  const [isLoading, setIsLoading] = useState(true)
  const [sessionError, setSessionError] = useState(false)
  const user = useSelector((state) => state.user)

  const handleRefreshFailure = useCallback(() => {
    dispatch(resetOrder())
    queryClient.clear()
    setSessionError(true)
  }, [dispatch, queryClient])

  useEffect(() => {
    const init = async () => {
      try {
        if (localStorage.getItem(UserService.AUTH_LOGGED_OUT_KEY) === 'true') {
          localStorage.removeItem('access_token')
          dispatch(resetUser())
          dispatch(resetOrder())
          queryClient.clear()
          return
        }

        let token = localStorage.getItem('access_token')
        let decoded = decodeTokenSafe(token)
        if (!decoded?.id || decoded.exp <= Date.now() / 1000) {
          const response = await UserService.refreshToken()
          token = response?.access_token
          decoded = decodeTokenSafe(token)
          if (!token || !decoded?.id) {
            throw new Error('Refresh response did not contain a valid access token')
          }
          UserService.persistAccessToken(token)
        }

        const currentUser = await UserService.getCurrentUserDetails(token)
        dispatch(updateUser({ ...currentUser, access_token: token }))
      } catch (error) {
        UserService.clearAccessToken()
        dispatch(resetUser())
        dispatch(resetOrder())
        queryClient.clear()
        setSessionError(true)
        if (error.response?.status !== 401) {
          message.error('Không thể khôi phục phiên đăng nhập. Vui lòng thử lại.')
        }
      } finally {
        setIsLoading(false)
      }
    }

    init()
  }, [dispatch, queryClient])

  const decodeTokenSafe = (token) => {
    try {
      if (!token) return null
      return jwt_decode(isJsonString(token) ? JSON.parse(token) : token)
    } catch {
      return null
    }
  }

  return (
    <div style={{height: '100vh', width: '100%'}}>
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <span>Đang tải...</span>
        </div>
      ) : (
        <Router>
          <SessionLifecycle onRefreshFailure={handleRefreshFailure} />
          <ScrollToTop />
          {sessionError && !user?.access_token
            ? <Navigate to="/sign-in" replace />
            : (
              <Routes>
                {routes.map((route) => {
                  const Page = route.page
                  const Layout = route.isShowHeader ? DefaultComponent : Fragment
                  return (
                    <Route key={route.path} path={route.path} element={
                      <AdminGuard>
                        <Layout>
                          <Page />
                        </Layout>
                      </AdminGuard>
                    } />
                  )
                })}
              </Routes>
            )}
        </Router>
      )}
    </div>
  )
}

export default App