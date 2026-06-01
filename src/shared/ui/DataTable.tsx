/**
 * DataTable — a small generic, sortable table. Filtering/searching is done by
 * the parent (pass already-filtered `rows`). Sortable columns provide
 * `sortValue`; the header toggles asc/desc with `aria-sort`. Rows are optionally
 * clickable (keyboard-accessible via role="button").
 */
import { useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'
import styles from './DataTable.module.css'

export interface Column<T> {
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
  sortValue?: (row: T) => number | string
  align?: 'start' | 'end' | 'center'
  width?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: readonly T[]
  getRowId: (row: T) => string
  onRowClick?: (row: T) => void
}

export function DataTable<T>({ columns, rows, getRowId, onRowClick }: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey)
    if (!sortKey || !col?.sortValue) return rows
    const sv = col.sortValue
    return [...rows].sort((a, b) => {
      const va = sv(a)
      const vb = sv(b)
      const cmp = va < vb ? -1 : va > vb ? 1 : 0
      return dir === 'asc' ? cmp : -cmp
    })
  }, [rows, sortKey, dir, columns])

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setDir('desc')
    }
  }

  return (
    <div className={styles['scroll']}>
      <table className={styles['table']}>
        <thead>
          <tr>
            {columns.map((c) => {
              const sortable = Boolean(c.sortValue)
              const isSorted = sortKey === c.key
              const ariaSort = !isSorted ? 'none' : dir === 'asc' ? 'ascending' : 'descending'
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={sortable ? ariaSort : undefined}
                  style={{ textAlign: c.align ?? 'start', width: c.width }}
                >
                  {sortable ? (
                    <button
                      type="button"
                      className={styles['sortBtn']}
                      onClick={() => toggleSort(c.key)}
                    >
                      {c.header}
                      {isSorted ? (
                        dir === 'asc' ? (
                          <ChevronUp size={13} aria-hidden="true" />
                        ) : (
                          <ChevronDown size={13} aria-hidden="true" />
                        )
                      ) : (
                        <ChevronsUpDown size={13} aria-hidden="true" className={styles['dim']} />
                      )}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={getRowId(row)}
              className={onRowClick ? styles['clickable'] : undefined}
              {...(onRowClick
                ? {
                    role: 'button',
                    tabIndex: 0,
                    onClick: () => onRowClick(row),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onRowClick(row)
                      }
                    },
                  }
                : {})}
            >
              {columns.map((c) => (
                <td key={c.key} style={{ textAlign: c.align ?? 'start' }}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
