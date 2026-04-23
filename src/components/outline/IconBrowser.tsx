import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { X, Search, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  loadIconManifest,
  getIconsByCategory,
  searchIcons,
  getIconUrl,
  type IconLibrary,
  type IconManifest,
} from '@/lib/icon-loader'
import type { SlideIconConfig } from './types'

/* ---------- Props ---------- */
interface IconBrowserProps {
  open: boolean
  onClose: () => void
  onSelect: (icon: SlideIconConfig | null) => void
  /** 当前已选图标，用于回显 */
  currentIcon?: SlideIconConfig
}

/* ---------- Constants ---------- */
const LIBRARIES: { key: IconLibrary; label: string }[] = [
  { key: 'chunk', label: 'Chunk' },
  { key: 'tabler-filled', label: 'Tabler Filled' },
  { key: 'tabler-outline', label: 'Tabler Outline' },
]

const BATCH_SIZE = 100
const DEBOUNCE_MS = 300

/* ---------- Component ---------- */
export function IconBrowser({ open, onClose, onSelect, currentIcon }: IconBrowserProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [manifest, setManifest] = useState<IconManifest | null>(null)
  const [activeLibrary, setActiveLibrary] = useState<IconLibrary>('chunk')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedIcon, setSelectedIcon] = useState<{ library: IconLibrary; name: string } | null>(null)
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE)

  // Load manifest when dialog opens
  useEffect(() => {
    if (!open) return
    if (!manifest) {
      loadIconManifest().then(setManifest).catch(console.error)
    }
    // Initialize selected icon from currentIcon
    if (currentIcon) {
      setSelectedIcon({ library: currentIcon.library, name: currentIcon.name })
      setActiveLibrary(currentIcon.library)
    } else {
      setSelectedIcon(null)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // Focus trap + restore focus
  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement
    requestAnimationFrame(() => dialogRef.current?.focus())
    return () => {
      previousFocusRef.current?.focus()
    }
  }, [open])

  // Debounce search input
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(searchQuery)
      setVisibleCount(BATCH_SIZE)
    }, DEBOUNCE_MS)
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [searchQuery])

  // Reset visible count when library changes
  useEffect(() => {
    setVisibleCount(BATCH_SIZE)
    setSearchQuery('')
    setDebouncedQuery('')
  }, [activeLibrary])

  // Keyboard handling
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
      return
    }
    if (e.key === 'Tab' && dialogRef.current) {
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  }, [onClose])

  // Computed: grouped or flat icon list
  const groupedIcons = useMemo(() => {
    if (!manifest) return {}
    if (debouncedQuery) return {} // search mode: no grouping
    return getIconsByCategory(manifest, activeLibrary)
  }, [manifest, activeLibrary, debouncedQuery])

  const searchResults = useMemo(() => {
    if (!manifest || !debouncedQuery) return []
    return searchIcons(manifest, activeLibrary, debouncedQuery)
  }, [manifest, activeLibrary, debouncedQuery])

  // The ordered icon list to render (for pagination)
  const displayList = useMemo(() => {
    if (debouncedQuery) return searchResults
    // Flatten grouped icons in alphabetical order
    const sortedKeys = Object.keys(groupedIcons).sort((a, b) => {
      if (a === '#') return 1
      if (b === '#') return -1
      return a.localeCompare(b)
    })
    return sortedKeys.flatMap((key) => groupedIcons[key])
  }, [debouncedQuery, searchResults, groupedIcons])

  const visibleIcons = displayList.slice(0, visibleCount)
  const hasMore = visibleCount < displayList.length

  // Scroll handler for auto-loading more
  const handleGridScroll = useCallback(() => {
    if (!gridRef.current || !hasMore) return
    const { scrollTop, scrollHeight, clientHeight } = gridRef.current
    if (scrollHeight - scrollTop - clientHeight < 100) {
      setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, displayList.length))
    }
  }, [hasMore, displayList.length])

  // Click on an icon
  const handleIconClick = useCallback((name: string) => {
    setSelectedIcon((prev) => {
      if (prev && prev.library === activeLibrary && prev.name === name) {
        return null // toggle off
      }
      return { library: activeLibrary, name }
    })
  }, [activeLibrary])

  // Confirm selection
  const handleConfirm = useCallback(() => {
    if (selectedIcon) {
      onSelect({ library: selectedIcon.library, name: selectedIcon.name })
    }
    onClose()
  }, [selectedIcon, onSelect, onClose])

  // Remove icon
  const handleRemove = useCallback(() => {
    onSelect(null)
    setSelectedIcon(null)
    onClose()
  }, [onSelect, onClose])

  // Library count
  const getLibraryCount = (lib: IconLibrary): number => {
    if (!manifest) return 0
    return manifest[lib]?.icons.length ?? 0
  }

  if (!open) return null

  // Build a map from visibleIcons for quick group lookup
  const visibleSet = new Set(visibleIcons)

  // Group headers for non-search mode
  const sortedGroupKeys = Object.keys(groupedIcons).sort((a, b) => {
    if (a === '#') return 1
    if (b === '#') return -1
    return a.localeCompare(b)
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="presentation">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="选择图标"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="relative bg-card border border-border rounded-2xl shadow-xl w-[640px] max-h-[85vh] mx-4 animate-scale-in outline-none flex flex-col"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-subheading text-foreground">选择图标</h3>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Library Tabs ── */}
        <div className="flex gap-1 px-5 pt-3">
          {LIBRARIES.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveLibrary(key)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                activeLibrary === key
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              {label} ({getLibraryCount(key)})
            </button>
          ))}
        </div>

        {/* ── Search ── */}
        <div className="px-5 pt-3 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索图标..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-input bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* ── Icon Grid ── */}
        <div
          ref={gridRef}
          onScroll={handleGridScroll}
          className="flex-1 overflow-y-auto px-5 py-2 min-h-0"
          style={{ height: 400 }}
        >
          {!manifest ? (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              加载中...
            </div>
          ) : debouncedQuery ? (
            /* Search mode: flat grid */
            searchResults.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                未找到匹配的图标
              </div>
            ) : (
              <div className="grid grid-cols-8 gap-2">
                {visibleIcons.map((name) => {
                  const isSelected = selectedIcon?.library === activeLibrary && selectedIcon.name === name
                  return (
                    <button
                      key={name}
                      onClick={() => handleIconClick(name)}
                      title={name}
                      className={cn(
                        'flex flex-col items-center justify-center p-2 rounded-lg transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-primary/10 border-2 border-primary ring-1 ring-primary/30'
                          : 'border-2 border-transparent hover:bg-secondary'
                      )}
                    >
                      <img
                        src={getIconUrl(activeLibrary, name)}
                        alt={name}
                        width={36}
                        height={36}
                        className="object-contain"
                        loading="lazy"
                      />
                      <span className="mt-1 text-[10px] text-muted-foreground truncate w-full text-center leading-tight">
                        {name.length > 8 ? name.slice(0, 7) + '…' : name}
                      </span>
                    </button>
                  )
                })}
              </div>
            )
          ) : (
            /* Category mode: grouped */
            sortedGroupKeys.map((groupKey) => {
              const groupIcons = groupedIcons[groupKey].filter((name) => visibleSet.has(name))
              if (groupIcons.length === 0) return null
              return (
                <div key={groupKey} className="mb-3">
                  <div className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 sticky top-0 bg-card py-1 z-10">
                    {groupKey === '#' ? '#' : groupKey.toUpperCase()}
                  </div>
                  <div className="grid grid-cols-8 gap-2">
                    {groupIcons.map((name) => {
                      const isSelected = selectedIcon?.library === activeLibrary && selectedIcon.name === name
                      return (
                        <button
                          key={name}
                          onClick={() => handleIconClick(name)}
                          title={name}
                          className={cn(
                            'flex flex-col items-center justify-center p-2 rounded-lg transition-colors cursor-pointer',
                            isSelected
                              ? 'bg-primary/10 border-2 border-primary ring-1 ring-primary/30'
                              : 'border-2 border-transparent hover:bg-secondary'
                          )}
                        >
                          <img
                            src={getIconUrl(activeLibrary, name)}
                            alt={name}
                            width={36}
                            height={36}
                            className="object-contain"
                            loading="lazy"
                          />
                          <span className="mt-1 text-[10px] text-muted-foreground truncate w-full text-center leading-tight">
                            {name.length > 8 ? name.slice(0, 7) + '…' : name}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })
          )}

          {/* Load more indicator */}
          {hasMore && manifest && (
            <div className="flex justify-center py-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, displayList.length))}
              >
                加载更多 ({displayList.length - visibleCount} 个剩余)
              </Button>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-border">
          {/* Left: selected preview */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {selectedIcon ? (
              <>
                <img
                  src={getIconUrl(selectedIcon.library, selectedIcon.name)}
                  alt={selectedIcon.name}
                  width={28}
                  height={28}
                  className="object-contain"
                />
                <span className="text-sm text-foreground truncate">{selectedIcon.name}</span>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">未选择图标</span>
            )}
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-2 shrink-0">
            {currentIcon && (
              <Button variant="ghost" size="sm" onClick={handleRemove} className="text-destructive hover:text-destructive">
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                移除图标
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={onClose}>
              取消
            </Button>
            <Button size="sm" onClick={handleConfirm} disabled={!selectedIcon}>
              确认
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
