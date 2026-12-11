import axios from 'axios'
import { getAllProduct, getProductType, searchProduct } from './ProductService'

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn()
  }
}))

jest.mock('./UserService', () => ({
  axiosJWT: {
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn()
  }
}))

describe('product search requests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.REACT_APP_API_URL = 'http://api.test'
    axios.get.mockResolvedValue({
      data: { status: 'OK', data: [{ _id: 'product-1', name: 'Phone' }] }
    })
  })

  test('search sends the literal keyword and existing pagination through Axios params', async () => {
    const keyword = '.* ^ $ ( [ \\ & #'
    const response = await searchProduct(keyword)

    expect(response.data[0].name).toBe('Phone')
    expect(axios.get).toHaveBeenCalledWith(
      'http://api.test/product/get-all',
      { params: { filter: keyword, limit: 8, page: 0 } }
    )
  })

  test('search rejects blank, oversized, and non-string keywords before requesting', async () => {
    for (const keyword of ['', '   ', 'x'.repeat(101), {}, []]) {
      await expect(searchProduct(keyword)).rejects.toThrow()
    }

    expect(axios.get).not.toHaveBeenCalled()
  })

  test('get-all omits absent and blank filters and lets the backend apply its default limit', async () => {
    await getAllProduct(undefined, undefined)
    expect(axios.get).toHaveBeenLastCalledWith(
      'http://api.test/product/get-all',
      { params: {} }
    )

    await getAllProduct('   ', undefined)
    expect(axios.get).toHaveBeenLastCalledWith(
      'http://api.test/product/get-all',
      { params: {} }
    )
  })

  test('get-all passes special characters as a query parameter and caps the requested limit', async () => {
    const keyword = 'phone & #.*'
    const response = await getAllProduct(keyword, 200)

    expect(response.data[0]._id).toBe('product-1')
    expect(axios.get).toHaveBeenLastCalledWith(
      'http://api.test/product/get-all',
      { params: { filter: keyword, limit: 100 } }
    )
  })

  test('get-all rejects malformed keywords and pagination before requesting', async () => {
    await expect(getAllProduct({}, 10)).rejects.toThrow()
    await expect(getAllProduct('x'.repeat(101), 10)).rejects.toThrow()
    await expect(getAllProduct(undefined, 0)).rejects.toThrow()
    await expect(getAllProduct(undefined, 1.5)).rejects.toThrow()

    expect(axios.get).not.toHaveBeenCalled()
  })

  test('type listing preserves valid page and limit parameters and bounds the limit', async () => {
    await getProductType('Phone')
    expect(axios.get).toHaveBeenLastCalledWith(
      'http://api.test/product/get-all',
      { params: { type: 'Phone', page: 0, limit: 10 } }
    )

    await getProductType('Phone', 2, 150)
    expect(axios.get).toHaveBeenLastCalledWith(
      'http://api.test/product/get-all',
      { params: { type: 'Phone', page: 2, limit: 100 } }
    )
  })

  test('search propagates backend HTTP 400 responses for the UI to display', async () => {
    const error = {
      response: {
        status: 400,
        data: { status: 'ERR', message: 'Keyword must be at most 100 characters' }
      }
    }
    axios.get.mockRejectedValueOnce(error)

    await expect(searchProduct('phone')).rejects.toBe(error)
  })
})
