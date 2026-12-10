import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { WrapperAllPrice, WrapperContentInfo, WrapperHeaderUser, WrapperInfoUser, WrapperItem, WrapperItemLabel, WrapperLabel, WrapperNameProduct, WrapperProduct, WrapperStyleContent } from './style'
import logo from '../../assets/images/logo.png'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as OrderService from '../../services/OrderService'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { orderContant } from '../../contant'
import { convertPrice } from '../../utils'
import { useDispatch, useSelector } from 'react-redux'
import { resetUser } from '../../redux/slides/userSlide'
import Loading from '../../components/LoadingComponent/Loading'
import { Breadcrumb } from 'antd'

const ORDER_DETAILS_QUERY_KEY = ['orders-details']

const OrderDetailsContent = ({ id, userId, accessToken, onUnauthorized }) => {
  const navigate = useNavigate()
  const [hasVerifiedCurrentRequest, setHasVerifiedCurrentRequest] = useState(false)

  const fetchDetailsOrder = async () => {
    const response = await OrderService.getDetailsOrder(id, accessToken)
    if (response?.status !== 'OK' || !response?.data) {
      throw new Error('Unable to retrieve order details')
    }
    return response.data
  }

  const queryOrder = useQuery({
    queryKey: [...ORDER_DETAILS_QUERY_KEY, userId, id],
    queryFn: fetchDetailsOrder,
    enabled: Boolean(id && userId && accessToken),
    staleTime: 0,
    cacheTime: 0,
    refetchOnMount: 'always',
    retry: false,
    onSuccess: () => setHasVerifiedCurrentRequest(true),
    onError: (error) => {
      setHasVerifiedCurrentRequest(false)
      if (error?.response?.status === 401) {
        onUnauthorized(userId)
      }
    }
  })
  const { isLoading, isFetching, isError, isSuccess, data: queryData } = queryOrder
  const verifiedData = hasVerifiedCurrentRequest
    && isSuccess
    && !isFetching
    && !isError
    ? queryData
    : undefined

  const priceMemo = useMemo(() => {
    const result = verifiedData?.orderItems?.reduce((total, cur) => {
      return total + ((cur.price * cur.amount))
    },0)
    return result
  },[verifiedData])

  if (!verifiedData) {
    return (
      <Loading isLoading={isLoading || isFetching}>
        {isError
          ? <div role="alert">Không thể tải chi tiết đơn hàng.</div>
          : <div />}
      </Loading>
    )
  }

  const handleDetailsProduct = (id) => {
    navigate(`/product-details/${id}`)
  }

  const data = queryData

  return (
   <Loading isLoading={false}>
     <div style={{width: '100%', height: '100vh', background: '#f5f5fa'}}>
      <div style={{ width: '1310px', margin: '0 auto'}}>
        <Breadcrumb
          style={{ padding: '16px 0', fontSize: '16px', fontWeight: '500' }}
          items={[
            {
              title: (
                <Link
                  to="/"
                >
                  Trang chủ
                </Link>
              ),
            },
            {
              title: (
                <Link
                  to="/my-order"
                >
                  Đơn hàng của tôi
                </Link>
              ),
            },
            {
              title: 'Chi tiết đơn hàng',
            },
          ]}
        />
        <WrapperHeaderUser>
          <WrapperInfoUser>
            <WrapperLabel>Địa chỉ người nhận</WrapperLabel>
            <WrapperContentInfo>
              <div className='name-info'>{data?.shippingAddress?.fullName}</div>
              <div className='address-info'><span>Địa chỉ: </span> {`${data?.shippingAddress?.address} - ${data?.shippingAddress?.city}`}</div>
              <div className='phone-info'><span>Điện thoại: </span> {data?.shippingAddress?.phone}</div>
            </WrapperContentInfo>
          </WrapperInfoUser>
          <WrapperInfoUser>
            <WrapperLabel>Hình thức thanh toán</WrapperLabel>
            <WrapperContentInfo>
              <div className='payment-info'>{orderContant.payment[data?.paymentMethod]}</div>
              <div className='status-payment' style={{ color: data?.isPaid ? '#52c41a' : '#ff4d4f' }}>{data?.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}</div>
            </WrapperContentInfo>
          </WrapperInfoUser>
          <WrapperInfoUser>
            <WrapperLabel>Trang thái đơn hàng</WrapperLabel>
            <WrapperContentInfo>
              <div className='payment-info'>{orderContant?.status?.[data?.status] || 'Không xác định'}</div>
            </WrapperContentInfo>
          </WrapperInfoUser>
          <WrapperInfoUser>
            <WrapperLabel>Thời gian đặt hàng</WrapperLabel>
            <WrapperContentInfo>
              <div className='payment-info'>{data?.createdAt && new Date(data.createdAt).toLocaleString('vi-VN')}</div>
            </WrapperContentInfo>
          </WrapperInfoUser>
        </WrapperHeaderUser>
        <WrapperStyleContent>
          <div style={{flex:1, display: 'flex', alignItems: 'center'}}>
            <div style={{width: '670px', fontSize: '16px'}}>Sản phẩm</div>
            <WrapperItemLabel>Giá</WrapperItemLabel>
            <WrapperItemLabel>Số lượng</WrapperItemLabel>
            <WrapperItemLabel>Giảm giá</WrapperItemLabel>
            <WrapperItemLabel>Thành tiền</WrapperItemLabel>
          </div>
          {data?.orderItems?.map((order) => {
            const price = order?.price || 0
            const amount = order?.amount || 0
            const discountPercent = Number(order?.discount) || 0
            const discountPrice = (price * discountPercent) / 100
            const finalUnitPrice = price - discountPrice
            const total = finalUnitPrice * amount
            return (
              <WrapperProduct key={order?._id}>
                <WrapperNameProduct>
                  <img
                    src={order?.image}
                    style={{
                      width: '70px',
                      height: '70px',
                      objectFit: 'cover',
                      border: '1px solid rgb(238, 238, 238)',
                      padding: '2px',
                      cursor: 'pointer'
                    }}
                    onClick={() =>  handleDetailsProduct(order?.product)}
                  />
                  <div
                    style={{
                      width: 260,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginLeft: '10px',
                      height: '70px',
                      cursor: 'pointer'
                    }}
                    onClick={() =>  handleDetailsProduct(order?.product)}
                  >
                    {order?.name}
                  </div>
                </WrapperNameProduct>

                <WrapperItem>{convertPrice(price)}</WrapperItem>

                <WrapperItem>{amount}</WrapperItem>

                <WrapperItem style={{ color: '#52c41a' }}>
                  {`${convertPrice(discountPrice)} (${discountPercent}%)`}
                </WrapperItem>

                <WrapperItem style={{ color: '#ff4d4f', fontWeight: '600' }}>
                  {convertPrice(total)}
                </WrapperItem>
              </WrapperProduct>
            )
          })}
          <WrapperAllPrice>
            <WrapperItemLabel>Phí vận chuyển</WrapperItemLabel>
            <WrapperItem>{convertPrice(data?.shippingPrice)}</WrapperItem>
          </WrapperAllPrice>
          <WrapperAllPrice>
            <WrapperItemLabel>Tổng cộng</WrapperItemLabel>
            <WrapperItem>{convertPrice(data?.totalPrice)}</WrapperItem>
          </WrapperAllPrice>
      </WrapperStyleContent>
      </div>
    </div>
   </Loading>
  )
}

const DetailsOrderPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const queryClient = useQueryClient()
  const user = useSelector((state) => state.user)
  const previousUserId = useRef(user?.id)
  const currentUserId = useRef(user?.id)
  const hasAuthentication = Boolean(user?.id && user?.access_token)
  currentUserId.current = user?.id

  useEffect(() => {
    const oldUserId = previousUserId.current
    if (oldUserId && oldUserId !== user?.id) {
      queryClient.removeQueries({
        queryKey: [...ORDER_DETAILS_QUERY_KEY, oldUserId]
      })
    }
    previousUserId.current = user?.id
  }, [queryClient, user?.id])

  useEffect(() => {
    if (!hasAuthentication) {
      queryClient.removeQueries({ queryKey: ORDER_DETAILS_QUERY_KEY })
      navigate('/sign-in', { replace: true })
    }
  }, [hasAuthentication, navigate, queryClient])

  const handleUnauthorized = useCallback((requestUserId) => {
    if (currentUserId.current !== requestUserId) {
      return
    }
    localStorage.removeItem('access_token')
    dispatch(resetUser())
    navigate('/sign-in', { replace: true })
  }, [dispatch, navigate])

  if (!hasAuthentication) {
    return (
      <Loading isLoading>
        <div />
      </Loading>
    )
  }

  return (
    <OrderDetailsContent
      key={JSON.stringify([user.id, id])}
      id={id}
      userId={user.id}
      accessToken={user.access_token}
      onUnauthorized={handleUnauthorized}
    />
  )
}

export default DetailsOrderPage