import { Globe } from 'lucide-react'
import { type CSSProperties, useEffect, useState } from 'react'
import { isCoordinateLocationName } from '../utils/airIndicator'

interface LocationLiveBadgeProps {
  locationName: string
  isAtDefault: boolean
  timeLabel: string
  timezone?: string
  isUnavailable: boolean
  isLoading: boolean
  error: string | null
  compact?: boolean
}

type CountryCode =
  | 'ID'
  | 'JP'
  | 'SG'
  | 'MY'
  | 'TH'
  | 'US'
  | 'GB'
  | 'AU'
  | 'KR'
  | 'DE'
  | 'FR'
  | 'NL'

const COUNTRY_NAME_TO_CODE: Record<string, CountryCode> = {
  indonesia: 'ID',
  japan: 'JP',
  jepang: 'JP',
  singapore: 'SG',
  singapura: 'SG',
  malaysia: 'MY',
  thailand: 'TH',
  'united states': 'US',
  'united states of america': 'US',
  'amerika serikat': 'US',
  'united kingdom': 'GB',
  inggris: 'GB',
  australia: 'AU',
  'south korea': 'KR',
  'korea selatan': 'KR',
  germany: 'DE',
  jerman: 'DE',
  france: 'FR',
  prancis: 'FR',
  netherlands: 'NL',
  belanda: 'NL',
}

function resolveCountryCode(
  locationName: string,
  isAtDefault: boolean,
): CountryCode | null {
  if (isAtDefault) return 'ID'
  if (isCoordinateLocationName(locationName)) return null
  const segments = locationName
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  const lastSegment = segments[segments.length - 1]
  if (!lastSegment) return null
  return COUNTRY_NAME_TO_CODE[lastSegment] ?? null
}

function formatNavbarLocation(
  locationName: string,
  isAtDefault: boolean,
): string {
  if (isAtDefault) return 'DI Yogyakarta, Indonesia'
  if (isCoordinateLocationName(locationName)) return 'Area Terpilih'

  const parts = locationName
    .split(',')
    .map((seg) => seg.trim())
    .filter(Boolean)

  if (parts.length <= 2) return parts.join(', ')
  return `${parts[0]}, ${parts[parts.length - 1]}`
}

function getRealtimeClock(timezone?: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      ...(timezone ? { timeZone: timezone } : {}),
    })
    return formatter.format(new Date()).replace(':', '.')
  } catch {
    const now = new Date()
    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    return `${hh}.${mm}`
  }
}

function CountryFlag({ code }: { code: CountryCode | null }) {
  if (!code) {
    return (
      <span
        aria-hidden="true"
        className="flex h-[18px] w-[26px] shrink-0 items-center justify-center rounded-[3px] border border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]"
      >
        <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[18px] w-[26px] shrink-0 overflow-hidden rounded-[3px] border border-[#E5E7EB] bg-white"
    >
      {code === 'ID' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="26" height="9" y="0" fill="#DC2626" />
          <rect width="26" height="9" y="9" fill="#FFFFFF" />
        </svg>
      )}
      {code === 'JP' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="26" height="18" fill="#FFFFFF" />
          <circle cx="13" cy="9" r="4.8" fill="#DC2626" />
        </svg>
      )}
      {code === 'SG' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="26" height="9" y="0" fill="#DC2626" />
          <rect width="26" height="9" y="9" fill="#FFFFFF" />
          <circle cx="6.2" cy="4.5" r="2.7" fill="#FFFFFF" />
          <circle cx="7.3" cy="4.5" r="2.3" fill="#DC2626" />
        </svg>
      )}
      {code === 'MY' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="26" height="18" fill="#FFFFFF" />
          <rect width="26" height="3" y="0" fill="#DC2626" />
          <rect width="26" height="3" y="6" fill="#DC2626" />
          <rect width="26" height="3" y="12" fill="#DC2626" />
          <rect width="12" height="9.5" fill="#1E3A8A" />
          <circle cx="6" cy="4.75" r="2.5" fill="#FACC15" />
        </svg>
      )}
      {code === 'TH' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="26" height="18" fill="#DC2626" />
          <rect width="26" height="12" y="3" fill="#FFFFFF" />
          <rect width="26" height="6" y="6" fill="#1E3A8A" />
        </svg>
      )}
      {code === 'DE' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="26" height="6" y="0" fill="#111827" />
          <rect width="26" height="6" y="6" fill="#DC2626" />
          <rect width="26" height="6" y="12" fill="#FACC15" />
        </svg>
      )}
      {code === 'FR' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="8.7" height="18" x="0" fill="#1D4ED8" />
          <rect width="8.7" height="18" x="8.65" fill="#FFFFFF" />
          <rect width="8.7" height="18" x="17.3" fill="#DC2626" />
        </svg>
      )}
      {code === 'NL' && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          <rect width="26" height="6" y="0" fill="#DC2626" />
          <rect width="26" height="6" y="6" fill="#FFFFFF" />
          <rect width="26" height="6" y="12" fill="#1D4ED8" />
        </svg>
      )}
      {(code === 'US' || code === 'GB' || code === 'AU' || code === 'KR') && (
        <svg viewBox="0 0 26 18" className="h-full w-full">
          {code === 'US' && (
            <>
              <rect width="26" height="18" fill="#FFFFFF" />
              <rect width="26" height="3" y="0" fill="#DC2626" />
              <rect width="26" height="3" y="6" fill="#DC2626" />
              <rect width="26" height="3" y="12" fill="#DC2626" />
              <rect width="12" height="9.5" fill="#1E3A8A" />
            </>
          )}
          {code === 'GB' && (
            <>
              <rect width="26" height="18" fill="#1E3A8A" />
              <path d="M0 0 L26 18 M26 0 L0 18" stroke="#FFFFFF" strokeWidth="3.2" />
              <path d="M13 0 V18 M0 9 H26" stroke="#FFFFFF" strokeWidth="5" />
              <path d="M13 0 V18 M0 9 H26" stroke="#DC2626" strokeWidth="3" />
            </>
          )}
          {code === 'AU' && (
            <>
              <rect width="26" height="18" fill="#1E3A8A" />
              <path d="M6.5 0 V9 M0 4.5 H13" stroke="#FFFFFF" strokeWidth="2.5" />
              <path d="M6.5 0 V9 M0 4.5 H13" stroke="#DC2626" strokeWidth="1.4" />
              <circle cx="19.5" cy="11" r="1.4" fill="#FFFFFF" />
              <circle cx="20" cy="5.5" r="1.1" fill="#FFFFFF" />
            </>
          )}
          {code === 'KR' && (
            <>
              <rect width="26" height="18" fill="#FFFFFF" />
              <circle cx="13" cy="9" r="4.5" fill="#DC2626" />
              <path d="M8.5 9 A4.5 4.5 0 0 0 17.5 9 Z" fill="#1D4ED8" />
            </>
          )}
        </svg>
      )}
    </span>
  )
}

export function LocationLiveBadge({
  locationName,
  isAtDefault,
  timeLabel,
  timezone,
  isUnavailable,
  isLoading,
  error,
  compact = false,
}: LocationLiveBadgeProps) {
  const [liveClock, setLiveClock] = useState<string>(() =>
    getRealtimeClock(timezone),
  )

  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveClock(getRealtimeClock(timezone))
    }, 5000)
    return () => window.clearInterval(id)
  }, [timezone])

  const countryCode = resolveCountryCode(locationName, isAtDefault)
  const displayLabel = formatNavbarLocation(locationName, isAtDefault)
  const activeClock = liveClock || timeLabel.replace(':', '.')

  let auraHex = '#22C55E'
  let statusText = 'Live'
  let statusTextClass = 'text-[#16A34A]'
  let timeText: string | null = activeClock

  if (error) {
    auraHex = '#EF4444'
    statusText = 'Gangguan'
    statusTextClass = 'text-[#DC2626]'
    timeText = null
  } else if (isLoading && isUnavailable) {
    auraHex = '#94A3B8'
    statusText = 'Memuat...'
    statusTextClass = 'text-[#64748B]'
    timeText = null
  } else if (isUnavailable) {
    auraHex = '#94A3B8'
    statusText = 'Standby'
    statusTextClass = 'text-[#64748B]'
    timeText = null
  }

  return (
    <div
      className={`airis-glass-chip inline-flex shrink-0 items-center gap-2.5 rounded-xl ${
        compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
      }`}
      title={displayLabel}
    >
      <CountryFlag code={countryCode} />
      <div className="min-w-0 leading-tight">
        <p
          className={`truncate font-semibold text-[#0F172A] ${
            compact
              ? 'max-w-[125px] text-[11px]'
              : 'max-w-[165px] text-xs lg:max-w-[205px]'
          }`}
        >
          {displayLabel}
        </p>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] leading-none tabular-nums">
          <span
            aria-hidden="true"
            className="airis-aura-dot !h-1.5 !w-1.5 shrink-0"
            style={{ '--aura-color': auraHex } as CSSProperties}
          />
          <span className={`font-medium ${statusTextClass}`}>{statusText}</span>
          {timeText && <span className="text-[#475569]">{timeText}</span>}
        </div>
      </div>
    </div>
  )
}