export const MAX_PRODUCT_SEARCH_KEYWORD_LENGTH = 100
export const MAX_PRODUCT_SEARCH_LIMIT = 100
export const MAX_PRODUCT_SEARCH_SKIP = 1000000

export const getProductSearchKeywordError = (keyword, { optional = false } = {}) => {
  if (keyword === undefined && optional) {
    return null
  }

  if (typeof keyword !== 'string') {
    return 'Từ khóa tìm kiếm phải là chuỗi'
  }

  if (keyword.length > MAX_PRODUCT_SEARCH_KEYWORD_LENGTH) {
    return `Từ khóa tìm kiếm không được vượt quá ${MAX_PRODUCT_SEARCH_KEYWORD_LENGTH} ký tự`
  }

  if (!keyword.trim() && !optional) {
    return 'Vui lòng nhập từ khóa tìm kiếm'
  }

  return null
}

export const assertProductSearchKeyword = (keyword, options) => {
  const error = getProductSearchKeywordError(keyword, options)
  if (error) {
    throw new TypeError(error)
  }

  return keyword
}

export const normalizeProductPagination = (page, limit) => {
  if (!Number.isSafeInteger(page) || page < 0) {
    throw new TypeError('page phải là số nguyên không âm')
  }

  if (!Number.isSafeInteger(limit) || limit <= 0) {
    throw new TypeError('limit phải là số nguyên dương')
  }

  const normalizedLimit = Math.min(limit, MAX_PRODUCT_SEARCH_LIMIT)
  const skip = page * normalizedLimit

  if (!Number.isSafeInteger(skip) || skip > MAX_PRODUCT_SEARCH_SKIP) {
    throw new TypeError(`page offset không được vượt quá ${MAX_PRODUCT_SEARCH_SKIP}`)
  }

  return { page, limit: normalizedLimit }
}
