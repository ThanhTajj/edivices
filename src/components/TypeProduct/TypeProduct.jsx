import React from 'react'
import { useNavigate } from 'react-router-dom'
import { WrapperType, IconWrapper, TypeName } from './styled'
import ProductTypeIcon, { getProductTypeColor } from '../ProductTypeIcon/ProductTypeIcon'

const TypeProduct = ({ name }) => {
  const navigate = useNavigate()
  const productType = name && typeof name === 'object' ? name : null
  const typeName = typeof productType?.type === 'string'
    ? productType.type
    : typeof name === 'string'
      ? name
      : ''

  const handleNavigateType = () => {
    navigate('/products', {
      state: typeName
    })
  }

  return (
    <WrapperType onClick={handleNavigateType}>
      <IconWrapper $color={getProductTypeColor(productType?.color)} data-testid="type-product-icon">
        <ProductTypeIcon iconUrl={productType?.iconUrl} />
      </IconWrapper>

      <TypeName>{typeName}</TypeName>
    </WrapperType>
  )
}

export default TypeProduct