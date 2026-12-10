import React from "react"
import { configureStore } from "@reduxjs/toolkit"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, render, screen, waitFor } from "@testing-library/react"
import { Provider } from "react-redux"
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom"
import DetailsOrderPage from "./DetailsOrderPage"
import * as OrderService from "../../services/OrderService"

jest.mock("../../services/OrderService", () => ({
  getDetailsOrder: jest.fn()
}))

const EMPTY_USER = {
  id: "",
  access_token: "",
  isAdmin: false
}

const userReducer = (state = { user: EMPTY_USER }, action) => {
  if (action.type === "test/setUser") {
    return { ...state, user: action.payload }
  }
  if (action.type === "user/resetUser") {
    return { ...state, user: EMPTY_USER }
  }
  return state
}

const createOrder = (fullName) => ({
  _id: "order-a",
  shippingAddress: {
    fullName,
    address: "1 Protected Street",
    city: "Test City",
    phone: "5550100"
  },
  orderItems: [],
  paymentMethod: "later_money",
  isPaid: false,
  status: "PENDING",
  createdAt: "2026-01-01T00:00:00.000Z",
  shippingPrice: 10,
  totalPrice: 100
})

const successResponse = (order) => ({
  status: "OK",
  data: order
})

const createRequestError = (status) => {
  const error = new Error(`Request failed with status ${status}`)
  error.response = { status }
  return error
}

const RouterActions = () => {
  const navigate = useNavigate()
  return (
    <>
      <button onClick={() => navigate("/details-order/order-b")}>Open order B</button>
      <button onClick={() => navigate("/details-order/order-a")}>Continue to order</button>
    </>
  )
}

const SignInPage = () => <div>Sign in</div>

const renderDetailsPage = ({ user = EMPTY_USER, orderId = "order-a", queryClient } = {}) => {
  const store = configureStore({
    reducer: userReducer,
    preloadedState: { user: { ...EMPTY_USER, ...user } }
  })
  const client = queryClient || new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })

  render(
    <Provider store={store}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/details-order/${orderId}`]}>
          <RouterActions />
          <Routes>
            <Route path="/details-order/:id" element={<DetailsOrderPage />} />
            <Route path="/sign-in" element={<SignInPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>
  )

  return { store, queryClient: client }
}

beforeEach(() => {
  jest.clearAllMocks()
})

test("does not call the API or render order data before authentication", async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(
    ["orders-details", "user-a", "order-a"],
    createOrder("Cached User")
  )

  renderDetailsPage({ queryClient })

  expect(await screen.findByText("Sign in")).toBeInTheDocument()
  expect(OrderService.getDetailsOrder).not.toHaveBeenCalled()
  expect(screen.queryByText("Cached User")).not.toBeInTheDocument()
  expect(queryClient.getQueryData(["orders-details", "user-a", "order-a"])).toBeUndefined()
})

test("does not expose order data while Redux authentication is initializing", async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(
    ["orders-details", "user-a", "order-a"],
    createOrder("Cached User")
  )

  renderDetailsPage({
    user: { id: "user-a", access_token: "" },
    queryClient
  })

  expect(await screen.findByText("Sign in")).toBeInTheDocument()
  expect(OrderService.getDetailsOrder).not.toHaveBeenCalled()
  expect(screen.queryByText("Cached User")).not.toBeInTheDocument()
  expect(queryClient.getQueryData(["orders-details", "user-a", "order-a"])).toBeUndefined()
})

test("shows User A order data only after the current request succeeds", async () => {
  OrderService.getDetailsOrder.mockResolvedValueOnce(successResponse(createOrder("User A")))

  renderDetailsPage({ user: { id: "user-a", access_token: "token-a" } })

  expect(screen.queryByText("User A")).not.toBeInTheDocument()
  expect(await screen.findByText("User A")).toBeInTheDocument()
  expect(OrderService.getDetailsOrder).toHaveBeenCalledWith("order-a", "token-a")
})

test("logout removes the visible order data and detail query cache", async () => {
  OrderService.getDetailsOrder.mockResolvedValueOnce(successResponse(createOrder("User A")))

  const { store, queryClient } = renderDetailsPage({
    user: { id: "user-a", access_token: "token-a" }
  })

  expect(await screen.findByText("User A")).toBeInTheDocument()

  act(() => {
    store.dispatch({ type: "user/resetUser" })
  })

  expect(await screen.findByText("Sign in")).toBeInTheDocument()
  expect(screen.queryByText("User A")).not.toBeInTheDocument()
  await waitFor(() => {
    expect(queryClient.getQueryData(["orders-details", "user-a", "order-a"])).toBeUndefined()
  })
})

test("a new user cannot see cached data for the same order ID", async () => {
  let resolveUserB
  OrderService.getDetailsOrder
    .mockResolvedValueOnce(successResponse(createOrder("User A")))
    .mockImplementationOnce(() => new Promise((resolve) => { resolveUserB = resolve }))

  const { store } = renderDetailsPage({
    user: { id: "user-a", access_token: "token-a" }
  })

  expect(await screen.findByText("User A")).toBeInTheDocument()

  act(() => {
    store.dispatch({
      type: "test/setUser",
      payload: { id: "user-b", access_token: "token-b", isAdmin: false }
    })
  })

  await waitFor(() => {
    expect(OrderService.getDetailsOrder).toHaveBeenCalledTimes(2)
  })
  expect(screen.queryByText("User A")).not.toBeInTheDocument()

  await act(async () => {
    resolveUserB(successResponse(createOrder("User B")))
  })
  expect(await screen.findByText("User B")).toBeInTheDocument()
})

test("a 401 clears order data and redirects to sign in", async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
  queryClient.setQueryData(
    ["orders-details", "user-a", "order-a"],
    createOrder("Cached User")
  )
  OrderService.getDetailsOrder.mockRejectedValueOnce(createRequestError(401))

  renderDetailsPage({
    user: { id: "user-a", access_token: "expired-token" },
    queryClient
  })

  expect(await screen.findByText("Sign in")).toBeInTheDocument()
  expect(screen.queryByText("Cached User")).not.toBeInTheDocument()
  await waitFor(() => {
    expect(queryClient.getQueryData(["orders-details", "user-a", "order-a"])).toBeUndefined()
  })
})

test.each([403, 404])("a %s response does not render cached order data", async (status) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
  queryClient.setQueryData(
    ["orders-details", "user-a", "order-a"],
    createOrder("Cached User")
  )
  OrderService.getDetailsOrder.mockRejectedValueOnce(createRequestError(status))

  renderDetailsPage({
    user: { id: "user-a", access_token: "token-a" },
    queryClient
  })

  expect(await screen.findByRole("alert")).toHaveTextContent("Không thể tải chi tiết đơn hàng")
  expect(screen.queryByText("Cached User")).not.toBeInTheDocument()
})

test("changing order IDs hides the previous order until the new request succeeds", async () => {
  let resolveOrderB
  OrderService.getDetailsOrder
    .mockResolvedValueOnce(successResponse(createOrder("Order A")))
    .mockImplementationOnce(() => new Promise((resolve) => { resolveOrderB = resolve }))

  renderDetailsPage({ user: { id: "user-a", access_token: "token-a" } })

  expect(await screen.findByText("Order A")).toBeInTheDocument()
  act(() => {
    screen.getByRole("button", { name: "Open order B" }).click()
  })

  await waitFor(() => {
    expect(OrderService.getDetailsOrder).toHaveBeenCalledWith("order-b", "token-a")
  })
  expect(screen.queryByText("Order A")).not.toBeInTheDocument()

  await act(async () => {
    resolveOrderB(successResponse(createOrder("Order B")))
  })
  expect(await screen.findByText("Order B")).toBeInTheDocument()
})
