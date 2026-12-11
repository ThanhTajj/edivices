import React, { useEffect, useState } from 'react'
import { WrapperContainerLeft, WrapperContainerRight, WrapperTextLight } from './style'
import InputForm from '../../components/InputForm/InputForm'
import ButtonComponent from '../../components/ButtonComponent/ButtonComponent'
import imageLogo from '../../assets/images/logo-login.png'
import { Image } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import * as UserService from '../../services/UserService'
import { useMutationHooks } from '../../hooks/useMutationHook'
import Loading from '../../components/LoadingComponent/Loading'
import jwtDecode from 'jwt-decode'
import { useDispatch } from 'react-redux'
import { resetUser, updateUser } from '../../redux/slides/userSlide'
import { loadCart, resetOrder } from '../../redux/slides/orderSlide'
import * as message from '../../components/Message/Message'

const getLoginErrorMessage = (error) => {
  if (error?.response?.status === 429) {
    return 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.'
  }
  if (!error?.response) {
    return 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.'
  }
  if (error.response.status >= 500) {
    return 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.'
  }
  return 'Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.'
}

const SignInPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const dispatch = useDispatch()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutationHooks(
    data => UserService.loginUser(data),
    { retry: false }
  )

  const {data, isPending, isError, error} = mutation

  const decodeTokenSafe = (token) => {
    try {
      if (!token || token === 'undefined' || token === 'null') return null
      return jwtDecode(token)
    } catch {
      return null
    }
  }

  useEffect(() => {
    if (!data) return

    if (data?.status !== 'OK') return
    if (!data?.access_token) return

    UserService.persistAccessToken(data.access_token)
    queryClient.clear()
    dispatch(resetUser())
    dispatch(resetOrder())

    const decoded = decodeTokenSafe(data.access_token)

    if (decoded?.id) {
      handleGetDetailsUser(decoded.id, data.access_token)
    }
  }, [data, dispatch, queryClient])

  const handleGetDetailsUser = async (id, token) => {
    if (!token) return
    try {
      const res = await UserService.getDetailsUser(id, token)
      dispatch(updateUser({ ...res?.data, access_token: token }))
      dispatch(loadCart({ userId: id }))
      message.success('Đăng nhập thành công')
      if (res?.data?.isAdmin) {
        navigate('/system/admin')
      } else {
        navigate('/')
      }
    } catch (error) {
      UserService.clearAccessToken()
      dispatch(resetUser())
      dispatch(resetOrder())
      queryClient.clear()
      message.error('Không thể tải thông tin tài khoản. Vui lòng thử lại.')
    }
  }

  const handleNavigateSignUp = () => {
    navigate('/sign-up')
  }

  const handleSignIn = () => {
    mutation.mutate({
      email,
      password
    })
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgb(0,0,0,0.53)',
        height: '100vh'
      }}
    >
      <div
        style={{
          width: '800px',
          height: '445px',
          borderRadius: '6px',
          background: '#fff',
          display: 'flex'
        }}
      >
        <WrapperContainerLeft>
          <h1>Xin chào,</h1>
          <p style={{ fontSize: '13px'}}>Đăng nhập hoặc tạo tài khoản</p>

          <InputForm
            style={{ marginBottom: '10px' }}
            placeholder="abc@gmail.com"
            value={email}
            onChange={(value) => setEmail(value)}
          />

          <InputForm
            placeholder="password"
            type="password"
            value={password}
            onChange={(value) => setPassword(value)}
          />

          {data?.status === 'ERR' && (
            <span role="alert" style={{ color: 'red' }}>
              Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.
            </span>
          )}
          {isError && (
            <span role="alert" style={{ color: 'red' }}>
              {getLoginErrorMessage(error)}
            </span>
          )}
          <Loading isLoading={isPending}>
            <ButtonComponent
              disabled={!email.length || !password.length}
              onClick={handleSignIn}
              styleButton={{
                background: 'rgb(255,57,69)',
                width: '100%',
                height: '48px',
                border: 'none',
                marginTop: '10px'
              }}
              textButton="Đăng nhập"
              styleTextButton={{ color: '#fff', fontSize: '15px' }}
            />
          </Loading>
          <p style={{margin: "15px 0 0 0"}}>
            <WrapperTextLight>Quên mật khẩu</WrapperTextLight>
          </p>

          <p style={{ fontSize: '13px', margin: "5px 0 0 0" }}>
            Chưa có tài khoản?{' '}
            <WrapperTextLight onClick={handleNavigateSignUp}>
              Tạo tài khoản
            </WrapperTextLight>
          </p>
        </WrapperContainerLeft>

        <WrapperContainerRight>
          <Image
            src={imageLogo}
            preview={false}
            alt="logo"
            height="203px"
            width="203px"
            style={{cursor: 'pointer'}}
            onClick={() => navigate('/')}
          />
          <div style={{fontSize:'20px', cursor:'pointer'}} onClick={() => navigate('/')}>Trang chủ</div>
        </WrapperContainerRight>
      </div>
    </div>
  )
}

export default SignInPage