import React, { useState } from 'react'
import { SectionBody, SectionHeader, SectionTitle, SectionSubtitle, ViewAllLink, WrapperButtonMore, WrapperSection, TitleWrapper, ProductTypeIconFrame } from './style'
import CardComponent from '../CardComponent/CardComponent'
import { useNavigate } from 'react-router-dom'
import { ArrowRightOutlined } from '@ant-design/icons'
import ProductTypeIcon, { getProductTypeColor } from '../ProductTypeIcon/ProductTypeIcon'

const getConsistentProductType = (products) => {
    const types = products.map((product) => product?.type)
    const firstType = types[0]

    if (!firstType || typeof firstType !== 'object' || Array.isArray(firstType)) {
        return null
    }

    const getTypeKey = (type) => {
        if (type?._id) return `id:${type._id}`
        if (typeof type?.type === 'string' && type.type.trim()) {
            return `name:${type.type.trim().toLowerCase()}`
        }
        return null
    }
    const getStringValue = (value) => typeof value === 'string' ? value : ''

    const firstTypeKey = getTypeKey(firstType)
    const firstName = typeof firstType.type === 'string' ? firstType.type.trim() : ''

    if (
        !firstTypeKey ||
        !firstName ||
        types.some((type) =>
            !type ||
            typeof type !== 'object' ||
            Array.isArray(type) ||
            getTypeKey(type) !== firstTypeKey ||
            typeof type.type !== 'string' ||
            type.type.trim() !== firstName ||
            getStringValue(type.iconUrl) !== getStringValue(firstType.iconUrl) ||
            getStringValue(type.color).toLowerCase() !== getStringValue(firstType.color).toLowerCase()
        )
    ) {
        return null
    }

    return firstType
}

const ProductSection = ({ title, subtitle = "", products }) => {
    const navigate = useNavigate()
    const [visibleCount, setVisibleCount] = useState(8)

    const handleNavigate = () => {
        const normalizedTitle = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "")?.replace(/ /g, '_')
        navigate(`/products`, { state: title })
    }

    if (!products || products.length === 0) return null;

    const visibleProducts = products?.slice(0, visibleCount)
    const productType = getConsistentProductType(products)
    const typeColor = getProductTypeColor(productType?.color)

    return (
        <WrapperSection>
            <SectionHeader>
                <TitleWrapper>
                    <SectionTitle>
                        <ProductTypeIconFrame $color={typeColor} data-testid="product-type-icon">
                            <ProductTypeIcon iconUrl={productType?.iconUrl} />
                        </ProductTypeIconFrame>
                        {title}
                    </SectionTitle>
                    <SectionSubtitle>{subtitle}</SectionSubtitle>
                </TitleWrapper>
                <ViewAllLink onClick={handleNavigate}>
                    Xem tất cả <ArrowRightOutlined />
                </ViewAllLink>
            </SectionHeader>
            <SectionBody>
                {visibleProducts?.map((product) => {
                    return (
                        <CardComponent
                            key={product._id}
                            countInStock={product.countInStock}
                            description={product.description}
                            image={product.image}
                            name={product.name}
                            price={product.price}
                            rating={product.rating}
                            type={product.type?.type}
                            selled={product.selled}
                            discount={product.discount}
                            id={product._id}
                        />
                    )
                })}
            </SectionBody>
            {products?.length > visibleCount && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
                    <WrapperButtonMore
                        textButton="Xem thêm"
                        type="outline"
                        onClick={() => setVisibleCount(prev => prev + 4)}
                    />
                </div>
            )}
        </WrapperSection>
    )
}

export default ProductSection
