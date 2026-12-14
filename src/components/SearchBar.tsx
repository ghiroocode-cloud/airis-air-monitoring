import { AnimatePresence } from 'framer-motion'
import { Loader2, LocateFixed, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_PRESET_LOCATIONS,
  searchOpenMeteoLocations,
} from '../services/openMeteoGeocoding'
import type { GeoSearchResult } from '../types/airQuality'
import { DEFAULT_LOCATION } from '../utils/airIndicator'
import { SearchResultsList } from './SearchResultsList'

interface SearchBarProps {
  onSelectLocation: (result: GeoSearchResult) => void
  onResetToDefault: () => void
  isAtDefault: boolean
  variant?: 'hero' | 'floating' | 'compact' | 'navbar'
  isScrolled?: boolean
}

interface RemoteSearchState {
  completedQuery: string
  results: GeoSearchResult[]
  hasError: boolean
}

const FLOATING_SHADOW =
  'shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_12px_rgba(15,23,42,0.06)]'

export function SearchBar({
  onSelectLocation,
  onResetToDefault,
  isAtDefault,
  variant = 'hero',
  isScrolled = false,
}: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [remoteState, setRemoteState] = useState<RemoteSearchState>({
    completedQuery: '',
    results: [],
    hasError: false,
  })
  const containerRef = useRef<HTMLDivElement>(null)

  const trimmedQuery = query.trim()
  const isShortQuery = trimmedQuery.length > 0 && trimmedQuery.length < 3
  const isSearching =
    trimmedQuery.length >= 3 && remoteState.completedQuery !== trimmedQuery

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (trimmedQuery.length < 3) return undefined

    const controller = new AbortController()
    const debounceTimer = window.setTimeout(() => {
      searchOpenMeteoLocations(trimmedQuery, controller.signal)
        .then((items) => {
          if (controller.signal.aborted) return
          setRemoteState({
            completedQuery: trimmedQuery,
            results: items,
            hasError: false,
          })
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          if (err instanceof DOMException && err.name === 'AbortError') return
          setRemoteState({
            completedQuery: trimmedQuery,
            results: [],
            hasError: true,
          })
        })
    }, 550)

    return () => {
      window.clearTimeout(debounceTimer)
      controller.abort()
    }
  }, [trimmedQuery])

  const suggestions = useMemo(() => {
    if (trimmedQuery.length === 0) return DEFAULT_PRESET_LOCATIONS
    if (trimmedQuery.length < 3) {
      const lowered = trimmedQuery.toLowerCase()
      return DEFAULT_PRESET_LOCATIONS.filter(
        (item) =>
          item.name.toLowerCase().includes(lowered) ||
          (item.admin1?.toLowerCase().includes(lowered) ?? false),
      )
    }
    return remoteState.completedQuery === trimmedQuery ? remoteState.results : []
  }, [trimmedQuery, remoteState])

  const handleChoose = (item: GeoSearchResult) => {
    setQuery(item.name)
    setIsOpen(false)
    onSelectLocation(item)
  }

  const isCompact = variant === 'compact'
  const isFloating = variant === 'floating'
  const isNavbar = variant === 'navbar'
  const sizeClasses = isCompact
    ? 'h-10 px-4'
    : isNavbar
      ? 'h-10 px-4'
      : 'h-11 px-4 sm:h-12 sm:px-5'
  const pillClasses = `${sizeClasses} ${isFloating ? FLOATING_SHADOW : ''}`
  const containerWidth = isCompact
    ? 'max-w-md'
    : isNavbar
      ? 'md:max-w-[420px] lg:max-w-[490px]'
      : isFloating
        ? ''
        : 'max-w-2xl'

  const surfaceClass = isNavbar
    ? isScrolled
      ? 'border-[#E5E7EB] bg-[#F8FAFC]/90 hover:border-[#CBD5E1] focus-within:bg-white'
      : 'border-white/75 bg-white/75 backdrop-blur-md hover:border-white focus-within:bg-white/95'
    : 'border-[#E5E7EB]/90 bg-white hover:border-[#D1D5DB]'

  return (
    <div
      ref={containerRef}
      className={`pointer-events-auto relative z-[1100] w-full overflow-visible ${containerWidth}`}
    >
      <div
        className={`flex items-center gap-2.5 rounded-full border transition-[background-color,border-color,box-shadow] duration-300 focus-within:border-[#9CA3AF] focus-within:ring-2 focus-within:ring-[#0F172A]/8 ${surfaceClass} ${pillClasses}`}
      >
        {isSearching ? (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-[#0F766E]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        ) : (
          <Search
            className="h-4 w-4 shrink-0 text-[#64748B]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        )}
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsOpen(false)
          }}
          onChange={(event) => {
            setQuery(event.target.value)
            setIsOpen(true)
          }}
          placeholder="Search Airis"
          aria-label="Cari lokasi di Airis"
          className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
        />

        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setIsOpen(true)
            }}
            aria-label="Bersihkan pencarian"
            className="cursor-pointer rounded-full p-1 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}

        {!isAtDefault && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setIsOpen(false)
              onResetToDefault()
            }}
            title={`Kembali ke ${DEFAULT_LOCATION.name}`}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#D1D5DB] hover:text-[#0F766E]"
          >
            <LocateFixed
              className="h-3.5 w-3.5"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Lokasi Awal</span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (
          <SearchResultsList
            trimmedQuery={trimmedQuery}
            isShortQuery={isShortQuery}
            isSearching={isSearching}
            hasError={remoteState.hasError}
            suggestions={suggestions}
            onChoose={handleChoose}
          />
        )}
      </AnimatePresence>
    </div>
  )
}