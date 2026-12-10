import React, { useState } from 'react'
import { TagsOutlined } from '@ant-design/icons'

export const DEFAULT_PRODUCT_TYPE_COLOR = '#f1f5f9'

export const getProductTypeColor = (color) => (
    typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)
        ? color
        : DEFAULT_PRODUCT_TYPE_COLOR
)

const isValidIconUrl = (value) => {
    if (typeof value !== 'string' || !value.trim()) return false

    try {
        const url = new URL(value.trim())
        return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname)
    } catch {
        return false
    }
}

const ProductTypeIcon = ({ iconUrl, size = 24 }) => {
    const [failedIconUrl, setFailedIconUrl] = useState('')
    const normalizedIconUrl = typeof iconUrl === 'string' ? iconUrl.trim() : ''

    if (!isValidIconUrl(normalizedIconUrl) || failedIconUrl === normalizedIconUrl) {
        return <TagsOutlined aria-hidden="true" />
    }

    return (
        <img
            data-testid="product-type-image"
            src={normalizedIconUrl}
            alt=""
            width={size}
            height={size}
            style={{ display: 'block', objectFit: 'contain' }}
            onError={() => setFailedIconUrl(normalizedIconUrl)}
        />
    )
}

export default ProductTypeIcon
