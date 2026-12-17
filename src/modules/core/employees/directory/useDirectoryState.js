/**
 * Purpose: The directory's search text and filters, kept in the browser's history entry, so going back from a
 * profile shows the same list. They aren't in the address or in browser storage.
 */
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useDebounce } from '../../../../shared/hooks/useDebounce.js'
import { NO_FILTERS } from './filters.js'

/** @param {string} tenantId  an entry left by another company's administrator is ignored */
export function useDirectoryState(tenantId) {
  const location = useLocation()
  const navigate = useNavigate()
  const saved = location.state?.directory?.tenantId === tenantId ? location.state.directory : null
  const [search, setSearch] = useState(saved?.search ?? '')
  const [filters, setFilters] = useState(saved?.filters ?? NO_FILTERS)
  const debouncedSearch = useDebounce(search.trim())

  const current = { tenantId, search: debouncedSearch, filters }
  const changed = JSON.stringify(current) !== JSON.stringify(saved ?? { tenantId, search: '', filters: NO_FILTERS })
  useEffect(() => {
    if (changed) navigate({ search: location.search }, { replace: true, state: { ...location.state, directory: current } })
  })

  return { search, setSearch, debouncedSearch, filters, setFilters }
}
