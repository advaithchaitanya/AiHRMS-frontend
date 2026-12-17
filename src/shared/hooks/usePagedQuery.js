/**
 * Purpose: useApiQuery for a list that comes in pages. Keeps the page number, goes back to the first
 * page when the key changes (e.g. other search text) and to the last one when the list got shorter.
 */
import { useState } from 'react'
import { useApiQuery } from './useApiQuery.js'

/**
 * @param {(page: number, signal: AbortSignal) => Promise<{ items: any[], total: number, pageSize: number }>} fetcher
 * @param {unknown[]} key  primitives that identify the list
 * @param {number|string|null} [version]  change it to load the same page again
 */
export function usePagedQuery(fetcher, key, version = 0) {
  const listKey = JSON.stringify(key)
  const [position, setPosition] = useState({ listKey, page: 1 })
  const page = position.listKey === listKey ? position.page : 1
  const query = useApiQuery((signal) => fetcher(page, signal), [...key, page, version])
  const setPage = (next) => setPosition({ listKey, page: next })

  const pageCount = query.data ? Math.max(1, Math.ceil(query.data.total / query.data.pageSize)) : 1
  if (query.data && !query.loading && page > pageCount) setPage(pageCount)

  return { ...query, page, pageCount, setPage }
}
