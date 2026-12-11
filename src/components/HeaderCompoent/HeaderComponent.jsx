import { Badge, Col, Popover } from 'antd'
import React, { useState, useEffect, useRef } from 'react'
import { WrapperContentPopup, WrapperHeader, WrapperHeaderAccount, WrapperTextHeader, WrapperNavLinks, NavLink, WrapperRight } from './style'
import {
  UserOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import * as UserService from '../../services/UserService'
import { resetUser } from '../../redux/slides/userSlide'
import Loading from '../LoadingComponent/Loading';
import { resetOrder } from '../../redux/slides/orderSlide';
import * as message from '../Message/Message'
import { useQueryClient } from '@tanstack/react-query'
import SearchBoxComponent from '../SearchBoxComponent/SearchBoxComponent';

const HeaderComponent = ({ isHiddenSearch = false, isHiddenCart = false }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useSelector((state) => state.user)
  const dispatch = useDispatch()
  const queryClient = useQueryClient()
  const [userName, setUserName] = useState('')
  const [userAvatar, setUserAvatar] = useState('')
  const [isOpenPopup, setIsOpenPopup] = useState(false)
  const order = useSelector((state) => state.order)
  const [loading, setLoading] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const searchRef = useRef(null)

  const handleNavigateLogin = () => {
    navigate('/sign-in')
  }

  const handleLogout = async () => {
    setLoading(true)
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
      setLoading(false)
      navigate('/')
    }
  }

  useEffect(() => {
    setLoading(true)
    setUserName(user?.name)
    setUserAvatar(user?.avatar)
    setLoading(false)
  }, [user?.name, user?.avatar])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearch(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const content = (
    <div>
      <WrapperContentPopup onClick={() => handleClickNavigate('profile')}>Thông tin người dùng</WrapperContentPopup>
      {user?.isAdmin && (
        <WrapperContentPopup onClick={() => handleClickNavigate('admin')}>Quản lí hệ thống</WrapperContentPopup>
      )}
      <WrapperContentPopup onClick={() => handleClickNavigate(`my-order`)}>Đơn hàng của tôi</WrapperContentPopup>
      <WrapperContentPopup onClick={() => handleClickNavigate()}>Đăng xuất</WrapperContentPopup>
    </div>
  );

  const handleClickNavigate = (type) => {
    if (type === 'profile') {
      navigate('/profile-user')
    } else if (type === 'admin') {
      navigate('/system/admin')
    } else if (type === 'my-order') {
      navigate('/my-order', {
        state: {
          id: user?.id,
          token: user?.access_token
        }
      })
    } else {
      handleLogout()
    }
    setIsOpenPopup(false)
  };

  return (
    <div style={{ width: '100%', display: 'flex', background: '#ffffff', justifyContent: 'center', borderBottom: '1px solid #f0f0f0' }}>
      <WrapperHeader>
        <WrapperTextHeader to='/'>
          Edivices
        </WrapperTextHeader>
        {!isHiddenSearch && (
          <Col span={11}>
            <div style={{ position: 'relative' }} ref={searchRef}>
              <SearchBoxComponent
                show={showSearch}
                setShow={setShowSearch}
              />
            </div>
          </Col>
        )}
        <WrapperNavLinks>
          <NavLink active={location.pathname === '/products'} onClick={() => navigate('/products')}>Sản phẩm</NavLink>
        </WrapperNavLinks>

        <WrapperRight>
          {!isHiddenCart && (
            <div onClick={() => navigate('/order')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', marginRight: '16px' }}>
              <Badge count={order?.orderItems?.length} size="small" offset={[-2, 2]}>
                <ShoppingCartOutlined style={{ fontSize: '22px', color: '#333' }} />
              </Badge>
            </div>
          )}

          <Loading isLoading={loading}>
            <WrapperHeaderAccount>
              {user?.access_token ? (
                <Popover
                  content={content}
                  trigger="click"
                  open={isOpenPopup}
                  onOpenChange={(open) => setIsOpenPopup(open)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    {userAvatar ? (
                      <img
                        src={userAvatar}
                        alt="avatar"
                        style={{
                          height: '32px',
                          width: '32px',
                          borderRadius: '50%',
                          objectFit: 'cover'
                        }}
                      />
                    ) : (
                      <UserOutlined style={{ fontSize: '20px' }} />
                    )}

                    <div style={{ maxWidth: 120, overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {userName?.length ? userName : user?.email || 'User'}
                    </div>
                  </div>
                </Popover>
              ) : (
                <div onClick={handleNavigateLogin} style={{ fontSize: '14px', cursor: 'pointer' }}>
                  Login
                </div>
              )}
            </WrapperHeaderAccount>
          </Loading>
        </WrapperRight>
      </WrapperHeader>
    </div>
  )
}

export default HeaderComponent