export const ADMIN_QUERY_KEYS = {
    users: ['admin', 'users'],
    orders: ['admin', 'orders'],
    products: ['admin', 'products'],
    typeProducts: ['admin', 'type-products'],
    productTypes: ['admin', 'product-types']
}

export const purgeAdminQueryCache = async (queryClient) => {
    const queryKeys = Object.values(ADMIN_QUERY_KEYS)
    await Promise.all(queryKeys.map((queryKey) => (
        queryClient.cancelQueries({ queryKey })
    )))
    queryKeys.forEach((queryKey) => {
        queryClient.removeQueries({ queryKey })
    })
}
