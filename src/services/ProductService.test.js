import { axiosJWT } from "./UserService"
import {
  createProductType,
  deleteManyProductType,
  deleteProductType,
  deleteReview,
  updateProductType,
  updateTypeSortSetting
} from "./ProductService"

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn()
  }
}))

jest.mock("./UserService", () => ({
  axiosJWT: {
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn()
  }
}))

const accessToken = "admin-access-token"
const authConfig = {
  headers: {
    Authorization: `Bearer ${accessToken}`,
    token: `Bearer ${accessToken}`
  }
}

describe("product type mutations", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.REACT_APP_API_URL = "http://api.test"
  })

  test("sends the token with create and update requests", async () => {
    const formData = new FormData()
    axiosJWT.post.mockResolvedValue({ data: { status: "OK" } })
    axiosJWT.put.mockResolvedValue({ data: { status: "OK" } })

    await createProductType(formData, accessToken)
    await updateProductType("type-id", formData, accessToken)

    expect(axiosJWT.post).toHaveBeenCalledWith(
      "http://api.test/product/create-type",
      formData,
      authConfig
    )
    expect(axiosJWT.put).toHaveBeenCalledWith(
      "http://api.test/product/update-type/type-id",
      formData,
      authConfig
    )
  })

  test("sends the token with delete, bulk-delete, and sort requests", async () => {
    axiosJWT.delete.mockResolvedValue({ data: { status: "OK" } })
    axiosJWT.post.mockResolvedValue({ data: { status: "OK" } })
    axiosJWT.put.mockResolvedValue({ data: { status: "OK" } })

    await deleteProductType("type-id", accessToken)
    await deleteManyProductType(["type-id"], accessToken)
    await updateTypeSortSetting("newest", accessToken)

    expect(axiosJWT.delete).toHaveBeenCalledWith(
      "http://api.test/product/delete-type/type-id",
      authConfig
    )
    expect(axiosJWT.post).toHaveBeenCalledWith(
      "http://api.test/product/delete-many-type",
      { ids: ["type-id"] },
      authConfig
    )
    expect(axiosJWT.put).toHaveBeenCalledWith(
      "http://api.test/product/type-sort-setting",
      { value: "newest" },
      authConfig
    )
  })

  test("does not construct a bearer header when no token is available", async () => {
    axiosJWT.delete.mockResolvedValue({ data: { status: "OK" } })

    await deleteProductType("type-id")

    expect(axiosJWT.delete).toHaveBeenCalledWith(
      "http://api.test/product/delete-type/type-id",
      { headers: {} }
    )
  })

  test("deletes a review with the authenticated request and returns the API response", async () => {
    const response = { status: "OK" }
    axiosJWT.delete.mockResolvedValue({ data: response })

    await expect(deleteReview("product-id", "review-id", accessToken)).resolves.toEqual(response)

    expect(axiosJWT.delete).toHaveBeenCalledWith(
      "http://api.test/product/review/product-id",
      { headers: { token: `Bearer ${accessToken}` } }
    )
  })

  test("propagates review deletion API rejections", async () => {
    const requestError = new Error("Request failed")
    axiosJWT.delete.mockRejectedValue(requestError)

    await expect(deleteReview("product-id", "review-id", accessToken)).rejects.toBe(requestError)
  })
})
