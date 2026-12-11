import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'

const AdminGuard = ({ children }) => {
  const user = useSelector((state) => state.user)
  const location = useLocation()
  const adminPath = '/system/admin'
  const isAdminRoute = location.pathname.startsWith(adminPath)
  const isAuthRoute = location.pathname === '/sign-in' || location.pathname === '/sign-up'

  if (isAdminRoute && !user?.isAdmin) {
    return <Navigate to="/" replace />
  }
  if (user?.isAdmin && !isAdminRoute && !isAuthRoute) {
    return <Navigate to={adminPath} replace />
  }
  return children
}

export default AdminGuard
