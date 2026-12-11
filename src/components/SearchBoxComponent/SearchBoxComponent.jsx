import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDebounce } from '../../hooks/useDebounce'
import SearchResultComponent from './SearchResultComponent'
import ButttonInputSearch from '../ButtonInputSearch/ButttonInputSearch'
import {
  getProductSearchKeywordError,
  MAX_PRODUCT_SEARCH_KEYWORD_LENGTH
} from '../../utils/productSearch'

const SearchBoxComponent = () => {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [searchError, setSearchError] = useState('')
  const searchDebounce = useDebounce(value, 500)
  const navigate = useNavigate()

  const handleSearch = () => {
    if (!value.trim()) return
    const error = getProductSearchKeywordError(value)
    if (error) {
      setSearchError(error)
      return
    }

    setOpen(false)
    setSearchError('')
    const params = new URLSearchParams({ keyword: value })
    navigate(`/product/search?${params.toString()}`)
  }

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <ButttonInputSearch
        size="large"
        bordered={false}
        placeholder="Tìm sản phẩm..."
        value={value}
        onChange={(e) => {
          const nextValue = e.target.value
          setValue(nextValue)
          setSearchError(
            nextValue.length > MAX_PRODUCT_SEARCH_KEYWORD_LENGTH
              ? getProductSearchKeywordError(nextValue)
              : ''
          )
          setOpen(true)
        }}
        onFocus={() => {
          if (searchDebounce) setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            handleSearch()
          }
        }}
        onClickButton={handleSearch}
        backgroundColorButton="#ffc400"
        colorButton="#0046ad"
      />

      {searchError && (
        <div role="alert" style={{ color: '#cf1322', padding: '4px 8px' }}>
          {searchError}
        </div>
      )}

      {open && searchDebounce && searchDebounce.length <= MAX_PRODUCT_SEARCH_KEYWORD_LENGTH && (
        <SearchResultComponent
          keyword={searchDebounce}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

export default SearchBoxComponent
