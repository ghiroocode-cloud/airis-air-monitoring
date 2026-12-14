import { motion, useReducedMotion } from 'framer-motion'
import { Loader2, MapPin } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { GeoSearchResult } from '../types/airQuality'

interface SearchResultsListProps {
  trimmedQuery: string
  isShortQuery: boolean
  isSearching: boolean
  hasError: boolean
  suggestions: GeoSearchResult[]
  onChoose: (item: GeoSearchResult) => void
}

const GLASS_POPOVER_STYLE: CSSProperties = {
  background:
    'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(248, 250, 252, 0.56) 100%)',
  backdropFilter: 'blur(24px) saturate(190%)',
  WebkitBackdropFilter: 'blur(24px) saturate(190%)',
  border: '1px solid rgba(255, 255, 255, 0.8)',
  boxShadow:
    '0 22px 52px -12px rgba(15, 23, 42, 0.22), inset 0 1px 1px rgba(255, 255, 255, 0.95)',
}

export function SearchResultsList({
  trimmedQuery,
  isShortQuery,
  isSearching,
  hasError,
  suggestions,
  onChoose,
}: SearchResultsListProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={
        shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, y: -6, scale: 0.98 }
      }
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      style={GLASS_POPOVER_STYLE}
      className="pointer-events-auto absolute right-0 left-0 z-[1250] mt-2.5 overflow-hidden rounded-2xl"
    >
      {trimmedQuery.length === 0 && (
        <p className="border-b border-white/60 bg-white/30 px-4 py-2.5 text-xs font-semibold tracking-[0.01em] text-[#475569]">
          Lokasi Populer Yogyakarta &amp; UGM
        </p>
      )}
      {isShortQuery && (
        <p className="border-b border-white/60 bg-white/30 px-4 py-2.5 text-xs font-medium text-[#475569]">
          Ketik minimal 3 karakter untuk mencari lokasi global maupun lokal
        </p>
      )}

      {isSearching ? (
        <div className="flex items-center gap-2.5 px-4 py-3.5 text-sm text-[#334155]">
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-[#0F766E]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Mencari lokasi &ldquo;{trimmedQuery}&rdquo;...</span>
        </div>
      ) : hasError && trimmedQuery.length >= 3 ? (
        <p className="px-4 py-3.5 text-sm leading-relaxed text-[#475569]">
          Gagal menghubungi layanan pencarian lokasi. Silakan periksa koneksi
          atau pilih titik langsung pada peta.
        </p>
      ) : suggestions.length === 0 ? (
        <p className="px-4 py-3.5 text-sm leading-relaxed text-[#475569]">
          {isShortQuery
            ? 'Teruskan mengetik minimal 3 karakter untuk mencari lokasi.'
            : `Lokasi "${trimmedQuery}" tidak ditemukan. Anda juga dapat mengklik titik langsung di peta.`}
        </p>
      ) : (
        <ul
          role="listbox"
          aria-label="Daftar saran lokasi"
          className="max-h-80 divide-y divide-white/45 overflow-y-auto py-1"
        >
          {suggestions.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onChoose(item)}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/65 focus-visible:bg-white/65 focus-visible:outline-none"
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/70 text-[#0F766E] shadow-2xs"
                >
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.9} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#0F172A]">
                    {item.name}
                  </p>
                  <p className="truncate text-xs text-[#475569]">
                    {[item.admin1, item.country].filter(Boolean).join(', ')}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  )
}