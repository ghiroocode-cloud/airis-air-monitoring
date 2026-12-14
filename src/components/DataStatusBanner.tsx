import { motion } from 'framer-motion'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { TAP_PRESS } from '../utils/motion'

interface DataStatusBannerProps {
  isLoading: boolean
  error: string | null
  onRetry: () => void
  compact?: boolean
}

export function DataStatusBanner({
  isLoading,
  error,
  onRetry,
  compact = false,
}: DataStatusBannerProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-teal-50/90 px-3 py-1 text-xs font-semibold text-[#0F766E]"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
        <span>Memuat data Open-Meteo...</span>
      </div>
    )
  }

  if (!error) return null

  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50/95 text-xs text-rose-900 ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3'
      }`}
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
        <span className="font-medium">{error}</span>
      </div>

      <motion.button
        type="button"
        whileTap={TAP_PRESS}
        onClick={onRetry}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Coba Lagi</span>
      </motion.button>
    </div>
  )
}
