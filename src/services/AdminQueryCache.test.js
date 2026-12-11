import { QueryClient } from '@tanstack/react-query'
import { ADMIN_QUERY_KEYS, purgeAdminQueryCache } from './AdminQueryCache'

test('purges all namespaced Admin queries without removing user-scoped order data', async () => {
  const queryClient = new QueryClient()
  Object.values(ADMIN_QUERY_KEYS).forEach((queryKey) => {
    queryClient.setQueryData(queryKey, { privileged: true })
  })
  queryClient.setQueryData(['orders'], [{ userOrder: true }])

  await purgeAdminQueryCache(queryClient)

  Object.values(ADMIN_QUERY_KEYS).forEach((queryKey) => {
    expect(queryClient.getQueryData(queryKey)).toBeUndefined()
  })
  expect(queryClient.getQueryData(['orders'])).toEqual([{ userOrder: true }])
  queryClient.clear()
})
