/**
 * Purpose: A table fed by usePagedQuery, with its loading, error and empty states, the total and the
 * page controls.
 */
import { ErrorState } from '../feedback/ErrorState.jsx'
import { LoadingSpinner } from '../feedback/LoadingSpinner.jsx'
import { Pagination } from '../navigation/Pagination.jsx'
import { DataTable } from './DataTable.jsx'

/**
 * @param {{ caption: string, query: object, columns: object[], empty: import('react').ReactNode,
 *           noun: [string, string] }} props  noun: singular and plural, e.g. ['department', 'departments']
 */
export function PagedTable({ caption, query, columns, empty, noun }) {
  const { data, loading, error, reload, page, pageCount, setPage } = query
  if (loading && !data) return <LoadingSpinner label={`Loading ${noun[1]}…`} />
  if (error) return <ErrorState error={error} onRetry={reload} />

  return (
    <>
      <DataTable caption={caption} columns={columns} rows={data.items} getRowKey={(row) => row.id} busy={loading} empty={empty} />
      <div className="mt-1 flex min-h-11 flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
        <span role="status">
          {data.total} {data.total === 1 ? noun[0] : noun[1]}
        </span>
        <Pagination page={page} pageCount={pageCount} onPage={setPage} />
      </div>
    </>
  )
}
