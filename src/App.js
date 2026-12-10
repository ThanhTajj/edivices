import React, { Fragment, useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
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

// Nếu là admin và không ở admin panel thì redirect thẳng vào /system/admin
const AdminGuard = ({ children }) => {
  const user = useSelector((state) => state.user)
  const location = useLocation()
  const adminPath = '/system/admin'
  const isAdminRoute = location.pathname.startsWith(adminPath)
  const isAuthRoute = location.pathname === '/sign-in' || location.pathname === '/sign-up'

  if (user?.isAdmin && !isAdminRoute && !isAuthRoute) {
    return <Navigate to={adminPath} replace />
  }
  return children
}

function App() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const uninstallInterceptors = UserService.setupAuthInterceptors(dispatch, () => {
      dispatch(resetOrder())
      queryClient.clear()
    })

    const init = async () => {
      try {
        if (localStorage.getItem(UserService.AUTH_LOGGED_OUT_KEY) === 'true') {
          localStorage.removeItem('access_token')
          dispatch(resetUser())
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
          dispatch(updateUser({ access_token: token }))
        }

        const response = await UserService.getDetailsUser(decoded.id, token)
        if (response?.status !== 'OK' || !response?.data) {
          throw new Error('Unable to restore the user session')
        }
        dispatch(updateUser({ ...response.data, access_token: token }))
      } catch (error) {
        if (error.response?.status === 401) {
          UserService.clearAccessToken()
          dispatch(resetUser())
          dispatch(resetOrder())
          queryClient.clear()
        } else {
          message.error('Không thể khôi phục phiên đăng nhập. Vui lòng thử lại.')
        }
      } finally {
        setIsLoading(false)
      }
    }

    init()
    return uninstallInterceptors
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
          <ScrollToTop />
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
        </Router>
      )}
    </div>
  )
}

export default App