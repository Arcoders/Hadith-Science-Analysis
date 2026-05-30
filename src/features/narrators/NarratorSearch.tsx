/**
 * Búsqueda de رواة en el sidebar. Port de ui.js:449 (buildNarratorSearch).
 * Debounced; resultados → abren el modal del راوي vía uiStore.
 */
import { useMemo, useState } from 'react'
import { NARRATORS_DB, TABAQAT } from '../../engine'
import { gradeClass } from '../../shared/format'
import { useDebouncedValue } from '../../shared/hooks/useDebouncedValue'
import { useUiStore } from '../../store/uiStore'
import { searchNarrators, MIN_QUERY_LEN } from './searchNarrators'
import styles from './NarratorSearch.module.css'

export function NarratorSearch() {
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query, 200)
  const openNarrator = useUiStore((s) => s.openNarrator)

  const hits = useMemo(() => searchNarrators(NARRATORS_DB, debounced), [debounced])
  const showResults = debounced.trim().length >= MIN_QUERY_LEN

  return (
    <div className={styles['box']}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="ابحث عن راوٍ…"
        aria-label="بحث في الرواة"
      />
      {showResults ? (
        hits.length ? (
          <div className={styles['results']} role="listbox" aria-label="نتائج البحث">
            {hits.map((n, i) => {
              const gv = n.gradeValue ?? 0.5
              const cls = gradeClass(gv)
              const meta = [
                TABAQAT[n.layer || 0] || '',
                n.city ? `• ${n.city}` : '',
                n.death ? `• ت ${n.death}هـ` : '',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <button
                  key={`${n.name}-${i}`}
                  type="button"
                  className={styles['item']}
                  role="option"
                  aria-selected={false}
                  onClick={() => {
                    openNarrator(n)
                    setQuery('')
                  }}
                >
                  <div className={styles['head']}>
                    <span className={styles['name']}>{n.name}</span>
                    <span className={`pill ${cls}`} style={{ fontSize: 10 }}>
                      {Math.round(gv * 100)}%
                    </span>
                  </div>
                  <div className="mini muted">{meta}</div>
                </button>
              )
            })}
          </div>
        ) : (
          <p className={`mini muted ${styles['empty']}`} role="status">
            لا نتائج
          </p>
        )
      ) : null}
    </div>
  )
}
