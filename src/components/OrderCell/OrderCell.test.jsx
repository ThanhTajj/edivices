import React from "react"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import OrderCell from "./OrderCell"
import * as ProductService from "../../services/ProductService"
import * as message from "../Message/Message"

jest.mock("../../services/ProductService", () => ({
  updateProductType: jest.fn(),
}))

jest.mock("../Message/Message", () => ({
  success: jest.fn(),
  error: jest.fn(),
}))

describe("OrderCell", () => {
  const queryClient = {
    invalidateQueries: jest.fn().mockResolvedValue(undefined),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  test("saves the new order, refreshes the product type list, and confirms success", async () => {
    ProductService.updateProductType.mockResolvedValue({ status: "OK" })

    render(
      <OrderCell
        value={2}
        record={{ _id: "earphones" }}
        queryClient={queryClient}
        accessToken="admin-token"
      />
    )

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "1" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }))

    await waitFor(() => {
      expect(message.success).toHaveBeenCalledWith(
        "Cập nhật thứ tự thành công"
      )
    })
    expect(ProductService.updateProductType).toHaveBeenCalledWith(
      "earphones",
      { order: 1 },
      "admin-token"
    )
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["product-types"],
    })
  })

  test("does not show success or refresh the list when the API rejects the update", async () => {
    ProductService.updateProductType.mockRejectedValue(
      new Error("Request failed")
    )

    render(
      <OrderCell
        value={2}
        record={{ _id: "earphones" }}
        queryClient={queryClient}
        accessToken="admin-token"
      />
    )

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "1" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }))

    await waitFor(() => {
      expect(message.error).toHaveBeenCalled()
    })
    expect(message.success).not.toHaveBeenCalled()
    expect(queryClient.invalidateQueries).not.toHaveBeenCalled()
  })

  test("does not show success when the API returns an error response", async () => {
    ProductService.updateProductType.mockResolvedValue({
      status: "ERR",
      message: "Invalid order",
    })

    render(
      <OrderCell
        value={2}
        record={{ _id: "earphones" }}
        queryClient={queryClient}
        accessToken="admin-token"
      />
    )

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "1" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }))

    await waitFor(() => {
      expect(message.error).toHaveBeenCalledWith("Invalid order")
    })
    expect(message.success).not.toHaveBeenCalled()
    expect(queryClient.invalidateQueries).not.toHaveBeenCalled()
  })
})
