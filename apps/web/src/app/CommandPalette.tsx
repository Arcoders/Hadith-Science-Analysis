/**
 * CommandPalette (⌘K / Ctrl+K) — fuzzy-ish launcher for navigation and quick
 * actions. Lightweight (no dependency). The parent mounts it only while open,
 * so state resets naturally; the input autofocuses on mount.
 */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Moon, Search, Sparkles } from 'lucide-react'
import { useAnalysisStore } from '../store/analysisStore'
import { useSettingsStore } from '../store/settingsStore'
import { NAV_ITEMS } from './navItems'
import styles from './CommandPalette.module.css'

interface Command {
  id: string
  label: string
  group: string
  run: () => void
}

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const fillGolden = useAnalysisStore((s) => s.fillGolden)
  const analyze = useAnalysisStore((s) => s.analyze)
  const toggleTheme = useSettingsStore((s) => s.toggleTheme)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const commands = useMemo<Command[]>(() => {
    const nav: Command[] = NAV_ITEMS.map((n) => ({
      id: `nav:${n.to}`,
      label: n.label,
      group: 'انتقال',
      run: () => void navigate(n.to),
    }))
    const actions: Command[] = [
      {
        id: 'act:golden',
        label: 'تحليل السلسلة الذهبية',
        group: 'إجراءات',
        run: () => {
          fillGolden()
          analyze()
          void navigate('/measure')
        },
      },
      {
        id: 'act:theme',
        label: 'تبديل السمة (فاتح/داكن)',
        group: 'إجراءات',
        run: () => toggleTheme(),
      },
    ]
    return [...nav, ...actions]
  }, [navigate, fillGolden, analyze, toggleTheme])

  const filtered = useMemo(() => {
    const q = query.trim()
    if (!q) return commands
    return commands.filter((c) => c.label.includes(q))
  }, [commands, query])

  const run = (cmd: Command | undefined) => {
    if (!cmd) return
    onClose()
    cmd.run()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      run(filtered[active])
    }
  }

  const safeActive = Math.min(active, Math.max(0, filtered.length - 1))

  return (
    <div
      className={styles['overlay']}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={styles['palette']} role="dialog" aria-modal="true" aria-label="لوحة الأوامر">
        <div className={styles['inputRow']}>
          <Search size={16} aria-hidden="true" className={styles['searchIcon']} />
          <input
            autoFocus
            type="text"
            className={styles['input']}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="ابحث عن صفحة أو أمر…"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-autocomplete="list"
            aria-activedescendant={
              filtered[safeActive] ? `cmd-${filtered[safeActive].id}` : undefined
            }
          />
          <kbd className={styles['kbd']}>Esc</kbd>
        </div>
        <ul id="cmdk-list" className={styles['list']} role="listbox" aria-label="الأوامر">
          {filtered.length === 0 ? (
            <li className={styles['empty']}>لا نتائج</li>
          ) : (
            filtered.map((c, i) => (
              <li
                key={c.id}
                id={`cmd-${c.id}`}
                role="option"
                aria-selected={i === safeActive}
                className={`${styles['item']} ${i === safeActive ? styles['itemActive'] : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => run(c)}
              >
                <span className={styles['itemIcon']} aria-hidden="true">
                  {c.group === 'إجراءات' ? (
                    c.id === 'act:theme' ? (
                      <Moon size={15} />
                    ) : (
                      <Sparkles size={15} />
                    )
                  ) : (
                    <ArrowLeft size={15} />
                  )}
                </span>
                <span className={styles['itemLabel']}>{c.label}</span>
                <span className={styles['itemGroup']}>{c.group}</span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}
