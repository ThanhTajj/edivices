import React from 'react'
import { LogoutOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import * as UserService from '../../services/UserService'
import { resetUser } from '../../redux/slides/userSlide'
import { resetOrder } from '../../redux/slides/orderSlide'
import * as message from '../Message/Message'
import { useQueryClient } from '@tanstack/react-query'

const AdminHeader = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.user)
  const queryClient = useQueryClient()

  const handleLogout = async () => {
    UserService.clearAccessToken()
    queryClient.clear()
    dispatch(resetUser())
    dispatch(resetOrder())
    try {
      await UserService.logoutUser()
      message.success('Đăng xuất thành công')
    } catch (error) {
      message.error(error?.response?.data?.message || 'Không thể kết nối máy chủ để đăng xuất')
    } finally {
      navigate('/sign-in')
    }
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      height: '56px',
      background: '#fff',
      borderBottom: '1px solid #f0f0f0',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>Edivices</span>
        <span style={{
          marginLeft: 8,
          padding: '2px 8px',
          background: '#eff6ff',
          color: '#3b82f6',
          borderRadius: 4,
          fontSize: 12,
          fontWeight: 600
        }}>
          Admin Panel
        </span>
      </div>

      {/* User info + Logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ color: '#555', fontSize: 14 }}>
          {user?.name || user?.email}
        </span>
        <Button
          icon={<LogoutOutlined />}
          onClick={handleLogout}
          danger
          size="small"
        >
          Đăng xuất
        </Button>
      </div>
    </div>
  )
}

export default AdminHeader
