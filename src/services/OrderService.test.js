import { axiosJWT } from "./UserService"
import { getDetailsOrder } from "./OrderService"

jest.mock("./UserService", () => ({
  axiosJWT: {
    get: jest.fn()
  }
}))

describe("order detail requests", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.REACT_APP_API_URL = "http://api.test"
  })

  test("sends the Redux access token using the backend token header contract", async () => {
    axiosJWT.get.mockResolvedValue({ data: { status: "OK" } })

    await getDetailsOrder("order-id", "redux-access-token")

    expect(axiosJWT.get).toHaveBeenCalledWith(
      "http://api.test/order/get-details-order/order-id",
      { headers: { token: "Bearer redux-access-token" } }
    )
  })

  test("does not make a request without an access token", async () => {
    await expect(getDetailsOrder("order-id")).rejects.toThrow(
      "Authentication is required to retrieve order details"
    )
    expect(axiosJWT.get).not.toHaveBeenCalled()
  })
})
