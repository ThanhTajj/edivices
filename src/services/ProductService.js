import axios from "axios"
import { axiosJWT } from "./UserService"
import {
  assertProductSearchKeyword,
  getProductSearchKeywordError,
  normalizeProductPagination
} from '../utils/productSearch'

const getProductTypeAuthHeaders = (access_token) => {
  if (!access_token) {
    return {}
  }

  const bearerToken = `Bearer ${access_token}`
  return {
    Authorization: bearerToken,
    token: bearerToken
  }
}

export const getAllProduct = async (search, limit) => {
  const params = {}

  if (search !== undefined) {
    const filterError = getProductSearchKeywordError(search, { optional: true })
    if (filterError) {
      throw new TypeError(filterError)
    }

    if (search.trim()) {
      params.filter = search
    }
  }

  if (limit !== undefined) {
    params.limit = normalizeProductPagination(0, limit).limit
  }

  const res = await axios.get(
    `${process.env.REACT_APP_API_URL}/product/get-all`,
    { params }
  )
  return res.data
}

export const getProductType = async (type, page = 0, limit = 10) => {
  const pagination = normalizeProductPagination(page, limit)
  if (typeof type !== 'string' || !type.trim()) {
    throw new TypeError('type phải là chuỗi không rỗng')
  }

  const res = await axios.get(
    `${process.env.REACT_APP_API_URL}/product/get-all`,
    {
      params: {
        type,
        ...pagination
      }
    }
  )
  return res.data
}

export const createProduct = async (data, access_token) => {
    const res = await axiosJWT.post(`${process.env.REACT_APP_API_URL}/product/create`, data, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const getDetailsProduct = async (id) => {
    const res = await axios.get(`${process.env.REACT_APP_API_URL}/product/get-details/${id}`)
    return res.data
}

export const updateProduct = async (id, access_token, data) => {
    const res = await axiosJWT.put(`${process.env.REACT_APP_API_URL}/product/update/${id}`, data, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const rateProduct = async (id, access_token, data) => {
  const res = await axiosJWT.post(
    `${process.env.REACT_APP_API_URL}/product/rate/${id}`,
    data,
    {
      headers:{
        token:`Bearer ${access_token}`
      }
    }
  )
  return res.data
}

export const deleteProduct = async (id, access_token) => {
    const res = await axiosJWT.delete(`${process.env.REACT_APP_API_URL}/product/delete/${id}`, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const deleteManyProduct = async (data, access_token,) => {
    const res = await axiosJWT.post(`${process.env.REACT_APP_API_URL}/product/delete-many`, data, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const getAllTypeProduct = async (sortType) => {
  const res = await axios.get(
    `${process.env.REACT_APP_API_URL}/product/get-all-type`,
    {
      params: { sort: sortType }
    }
  )
  return res.data
}

export const updateProductType = async (id, data, access_token) => {
  const res = await axiosJWT.put(
    `${process.env.REACT_APP_API_URL}/product/update-type/${id}`,
    data,
    {
      headers: getProductTypeAuthHeaders(access_token)
    }
  )
  return res.data
}

export const searchProduct = async (keyword) => {
  assertProductSearchKeyword(keyword)

  const res = await axios.get(
    `${process.env.REACT_APP_API_URL}/product/get-all`,
    {
      params: {
        filter: keyword,
        limit: 8,
        page: 0
      }
    }
  )
  return res.data
}

export const deleteReview = async (id, reviewId, token) => {
  const res = await axiosJWT.delete(
    `${process.env.REACT_APP_API_URL}/product/review/${id}`,
    {
      headers:{
        token:`Bearer ${token}`
      }
    }
  )
  return res.data
}

export const createProductType = async (data, access_token) => {
  const res = await axiosJWT.post(
    `${process.env.REACT_APP_API_URL}/product/create-type`,
    data,
    {
      headers: getProductTypeAuthHeaders(access_token)
    }
  )
  return res.data
}

export const deleteProductType = async (id, access_token) => {
  const res = await axiosJWT.delete(
    `${process.env.REACT_APP_API_URL}/product/delete-type/${id}`,
    {
      headers: getProductTypeAuthHeaders(access_token)
    }
  )
  return res.data
}

export const updateTypeSortSetting = async (value, access_token) => {
  const res = await axiosJWT.put(
    `${process.env.REACT_APP_API_URL}/product/type-sort-setting`,
    { value },
    {
      headers: getProductTypeAuthHeaders(access_token)
    }
  )
  return res.data
}

export const getTypeSortSetting = async () => {
  const res = await axios.get(
    `${process.env.REACT_APP_API_URL}/product/type-sort-setting`
  )
  return res.data
}

export const deleteManyProductType = async (ids, access_token) => {
  const res = await axiosJWT.post(
    `${process.env.REACT_APP_API_URL}/product/delete-many-type`,
    { ids },
    {
      headers: getProductTypeAuthHeaders(access_token)
    }
  )
  return res.data
}