import { axiosJWT } from "./UserService"

export const createOrder = async (data,access_token) => {
  const res = await axiosJWT.post(`${process.env.REACT_APP_API_URL}/order/create/${data.user}`, data, {
      headers: {
          token: `Bearer ${access_token}`,
      }
  })
  return res.data
}

export const getOrderByUserId = async (id,access_token) => {
  const res = await axiosJWT.get(`${process.env.REACT_APP_API_URL}/order/get-all-order/${id}`, {
      headers: {
          token: `Bearer ${access_token}`,
      }
  })
  return res.data
}

export const getDetailsOrder = async (id,access_token) => {
  if (!access_token) {
    throw new Error("Authentication is required to retrieve order details")
  }
  const res = await axiosJWT.get(`${process.env.REACT_APP_API_URL}/order/get-details-order/${id}`, {
      headers: {
          token: `Bearer ${access_token}`,
      }
  })
  return res.data
}

export const cancelOrder = async (id, access_token) => {
  const res = await axiosJWT.delete(
    `${process.env.REACT_APP_API_URL}/order/cancel-order/${id}`,
    {
      headers: {
        token: `Bearer ${access_token}`,
      }
    }
  )
  return res.data
}

export const getAllOrder = async (access_token) => {
  const res = await axiosJWT.get(`${process.env.REACT_APP_API_URL}/order/get-all-order`, {
      headers: {
          token: `Bearer ${access_token}`,
      }
  })
  return res.data
}

export const updateOrderStatus = async (id, access_token, data) => {
  const res = await axiosJWT.put(
    `${process.env.REACT_APP_API_URL}/order/update-status/${id}`,
    data,
    {
      headers: {
        token: `Bearer ${access_token}`,
      },
    }
  )
  return res.data
}

export const refundOrder = async (id, token) => {
  const res = await axiosJWT.put(
    `${process.env.REACT_APP_API_URL}/order/refund/${id}`,
    {},
    {
      headers: {
        token: `Bearer ${token}`,
      },
    }
  )
  return res.data
}

export const deleteManyOrder = async (data, token) => {
  const res = await axiosJWT.post(
    `${process.env.REACT_APP_API_URL}/order/delete-many`,
    data,
    {
      headers: {
        token: `Bearer ${token}`,
      },
    }
  )
  return res.data
}