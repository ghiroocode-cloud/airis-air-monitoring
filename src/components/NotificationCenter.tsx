import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  ChevronRight,
  Clock,
  Sparkles,
  Wind,
} from 'lucide-react'
import {
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useUserSession } from '../context/UserSessionContext'
import { type CityAirSummary, getAqiVisualMeta } from '../data/cityDirectory'
import type { LocationAirData } from '../types/airQuality'
import { isCoordinateLocationName } from '../utils/airIndicator'
import { TAP_PRESS } from '../utils/motion'
import { getStatusPalette } from '../utils/statusPalette'

interface NotificationCenterProps {
  data: LocationAirData
  isAtDefault: boolean
  cities?: CityAirSummary[]
  onSelectCity?: (city: CityAirSummary) => void
}

type NotificationKind = 'alert' | 'slot' | 'daily' | 'city'
type FilterTab = 'all' | 'alert'

interface AirNotificationItem {
  id: string
  kind: NotificationKind
  title: string
  message: string
  meta: string
  accentColor: string
  city?: CityAirSummary
}

const READ_STORAGE_KEY = 'airis_read_notif_ids_v1'
const DESKTOP_ENABLED_KEY = 'airis_desktop_notif_enabled_v1'
const LAST_DESKTOP_SLOT_KEY = 'airis_last_desktop_slot_v1'

const GLASS_POPOVER_STYLE: CSSProperties = {
  background:
    'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(248, 250, 252, 0.56) 100%)',
  backdropFilter: 'blur(24px) saturate(190%)',
  WebkitBackdropFilter: 'blur(24px) saturate(190%)',
  border: '1px solid rgba(255, 255, 255, 0.8)',
  boxShadow:
    '0 22px 52px -12px rgba(15, 23, 42, 0.22), inset 0 1px 1px rgba(255, 255, 255, 0.95)',
}

function getThreeHourSlot(date: Date): {
  slotKey: string
  slotLabel: string
  nextSlotLabel: string
} {
  const slotHour = Math.floor(date.getHours() / 3) * 3
  const nextHour = (slotHour + 3) % 24
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    slotKey: `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-s${slotHour}`,
    slotLabel: `${pad(slotHour)}.00 WIB`,
    nextSlotLabel: `${pad(nextHour)}.00 WIB`,
  }
}

function getLocationShortName(
  locationName: string,
  isAtDefault: boolean,
): string {
  if (isAtDefault) return 'Yogyakarta'
  if (isCoordinateLocationName(locationName)) return 'Area Terpilih'
  return locationName.split(',')[0].trim() || 'Lokasi Aktif'
}

function loadReadIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'))
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  return new Set()
}

function saveReadIds(ids: Set<string>) {
  try {
    const trimmed = Array.from(ids).slice(-80)
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(trimmed))
  } catch {
    // Abaikan jika penyimpanan penuh/diblokir
  }
}

export function NotificationCenter({
  data,
  isAtDefault,
  cities = [],
  onSelectCity,
}: NotificationCenterProps) {
  const shouldReduceMotion = useReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const { sensitivity } = useUserSession()

  const [isOpen, setIsOpen] = useState(false)
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all')
  const [slotInfo, setSlotInfo] = useState(() => getThreeHourSlot(new Date()))
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds())

  const browserSupported =
    typeof window !== 'undefined' && 'Notification' in window

  const [desktopEnabled, setDesktopEnabled] = useState<boolean>(() => {
    if (!browserSupported) return false
    try {
      return (
        window.Notification.permission === 'granted' &&
        window.localStorage.getItem(DESKTOP_ENABLED_KEY) === 'true'
      )
    } catch {
      return false
    }
  })
  const [desktopStatusNote, setDesktopStatusNote] = useState<string | null>(
    null,
  )

  useEffect(() => {
    const interval = window.setInterval(() => {
      const next = getThreeHourSlot(new Date())
      setSlotInfo((prev) => (prev.slotKey === next.slotKey ? prev : next))
    }, 60_000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const locationShort = getLocationShortName(data.locationName, isAtDefault)

  const notifications = useMemo<AirNotificationItem[]>(() => {
    const items: AirNotificationItem[] = []
    const current = data.current
    const aqi =
      current.aqi !== null && !Number.isNaN(current.aqi)
        ? Math.round(current.aqi)
        : null
    const pm25 =
      current.pm25 !== null && !Number.isNaN(current.pm25)
        ? Number(current.pm25.toFixed(1))
        : null
    const temp =
      current.temperature !== null && !Number.isNaN(current.temperature)
        ? Number(current.temperature.toFixed(1))
        : null
    const palette = getStatusPalette(current.indicator)
    const locKey = `${data.lat.toFixed(2)}_${data.lon.toFixed(2)}`

    const aqiLimit =
      sensitivity === 'sensitive' ? 50 : sensitivity === 'outdoor' ? 75 : 100
    const pm25Limit =
      sensitivity === 'sensitive' ? 15 : sensitivity === 'outdoor' ? 35 : 55
    const isHeatAlert = sensitivity === 'outdoor' && temp !== null && temp >= 32

    if (
      (aqi !== null && aqi > aqiLimit) ||
      (pm25 !== null && pm25 > pm25Limit) ||
      isHeatAlert
    ) {
      const advice =
        (aqi !== null && aqi > 150) || (pm25 !== null && pm25 > 55)
          ? 'Gunakan masker saat di luar dan kurangi olahraga berat di ruang terbuka.'
          : sensitivity === 'sensitive'
            ? 'Profil Sensitif aktif: hindari paparan udara luar terlalu lama dan siapkan masker.'
            : isHeatAlert
              ? `Suhu mencapai ${temp}°C. Perbanyak hidrasi dan cari area teduh saat beraktivitas.`
              : 'Pertimbangkan membatasi aktivitas fisik intens di luar ruangan.'

      items.push({
        id: `alert-${sensitivity}-${locKey}-${slotInfo.slotKey}`,
        kind: 'alert',
        title: `Peringatan Udara ${locationShort}`,
        message: `AQI ${aqi ?? '-'} (${current.indicator})${
          pm25 !== null ? ` · PM2.5 ${pm25} µg/m³` : ''
        }. ${advice}`,
        meta: `Ambang ${
          sensitivity === 'sensitive'
            ? 'Sensitif'
            : sensitivity === 'outdoor'
              ? 'Outdoor'
              : 'Umum'
        } · ${slotInfo.slotLabel}`,
        accentColor: palette.line,
      })
    } else if (aqi !== null && aqi <= 50) {
      items.push({
        id: `clean-${locKey}-${slotInfo.slotKey}`,
        kind: 'daily',
        title: `Udara ${locationShort} Bersih`,
        message: `Indeks AQI ${aqi} (${current.indicator})${
          pm25 !== null ? ` dengan PM2.5 ${pm25} µg/m³` : ''
        }. Kondisi ideal untuk aktivitas luar ruangan.`,
        meta: `Status saat ini · ${slotInfo.slotLabel}`,
        accentColor: '#22C55E',
      })
    }

    const validWindow = data.series
      .slice(0, 24)
      .filter((p) => p.pm25 !== null && !Number.isNaN(p.pm25))

    if (pm25 !== null) {
      const refPoint = validWindow[3] ?? validWindow[validWindow.length - 1]
      let trendDesc = `PM2.5 terpantau ${pm25} µg/m³.`
      if (refPoint && refPoint.pm25 !== null) {
        const diff = Number((refPoint.pm25 - pm25).toFixed(1))
        if (Math.abs(diff) < 1.5) {
          trendDesc = `PM2.5 di kisaran ${pm25} µg/m³ dan cenderung stabil 3 jam ke depan.`
        } else if (diff > 0) {
          trendDesc = `PM2.5 saat ini ${pm25} µg/m³, diprediksi naik +${diff} µg/m³ mendekati ${slotInfo.nextSlotLabel}.`
        } else {
          trendDesc = `PM2.5 saat ini ${pm25} µg/m³, diprediksi membaik ${diff} µg/m³ mendekati ${slotInfo.nextSlotLabel}.`
        }
      }

      items.push({
        id: `slot-${locKey}-${slotInfo.slotKey}`,
        kind: 'slot',
        title: `Laporan Slot ${slotInfo.slotLabel}`,
        message: `${locationShort}: ${trendDesc}`,
        meta: `Update berkala tiap 3 jam · berikutnya ${slotInfo.nextSlotLabel}`,
        accentColor: '#0F766E',
      })
    }

    if (validWindow.length >= 2) {
      let cleanest = validWindow[0]
      let highest = validWindow[0]
      for (const pt of validWindow) {
        if ((pt.pm25 ?? Infinity) < (cleanest.pm25 ?? Infinity)) cleanest = pt
        if ((pt.pm25 ?? -Infinity) > (highest.pm25 ?? -Infinity)) highest = pt
      }

      const cleanClock = cleanest.timeLabel.replace(':', '.')
      const peakClock = highest.timeLabel.replace(':', '.')
      const cleanVal = cleanest.pm25 !== null ? cleanest.pm25.toFixed(1) : '-'
      const peakVal = highest.pm25 !== null ? highest.pm25.toFixed(1) : '-'

      items.push({
        id: `daily-${locKey}-${slotInfo.slotKey.slice(0, 10)}`,
        kind: 'daily',
        title: `Daily Report · ${locationShort}`,
        message: `Udara terbaik diprediksi pukul ${cleanClock} WIB (PM2.5 ${cleanVal} µg/m³), puncak polusi sekitar ${peakClock} WIB (${peakVal} µg/m³).`,
        meta: 'Ringkasan 24 jam',
        accentColor: '#0284C7',
      })
    }

    if (cities.length >= 2) {
      const sortedByAqi = [...cities].sort((a, b) => b.aqi - a.aqi)
      const highestCity = sortedByAqi[0]
      const cleanestCity = sortedByAqi[sortedByAqi.length - 1]

      if (highestCity) {
        const meta = getAqiVisualMeta(highestCity.aqi)
        items.push({
          id: `city-high-${highestCity.id}-${slotInfo.slotKey}`,
          kind: highestCity.aqi > aqiLimit ? 'alert' : 'city',
          title: `Polusi Tertinggi: ${highestCity.name}`,
          message: `Tercatat ${highestCity.aqi} AQI (${meta.label}) dengan PM2.5 ${highestCity.pm25.toFixed(1)} µg/m³. Klik untuk pantau lokasi.`,
          meta: `${highestCity.country} · Sorotan kota`,
          accentColor:
            highestCity.aqi > 150
              ? '#DC2626'
              : highestCity.aqi > 100
                ? '#EA580C'
                : '#EAB308',
          city: highestCity,
        })
      }

      if (cleanestCity && cleanestCity.id !== highestCity?.id) {
        const meta = getAqiVisualMeta(cleanestCity.aqi)
        items.push({
          id: `city-clean-${cleanestCity.id}-${slotInfo.slotKey}`,
          kind: 'city',
          title: `Udara Terbaik: ${cleanestCity.name}`,
          message: `Tercatat ${cleanestCity.aqi} AQI (${meta.label}) dengan PM2.5 ${cleanestCity.pm25.toFixed(1)} µg/m³. Klik untuk lihat detail.`,
          meta: `${cleanestCity.country} · Sorotan kota`,
          accentColor: '#16A34A',
          city: cleanestCity,
        })
      }
    }

    return items
  }, [
    cities,
    data.current,
    data.lat,
    data.lon,
    data.series,
    locationShort,
    sensitivity,
    slotInfo,
  ])

  useEffect(() => {
    if (!desktopEnabled || !browserSupported) return
    if (window.Notification.permission !== 'granted') return
    if (data.current.aqi === null || Number.isNaN(data.current.aqi)) return

    try {
      const lastSentSlot = window.localStorage.getItem(LAST_DESKTOP_SLOT_KEY)
      if (lastSentSlot === slotInfo.slotKey) return

      const aqi = Math.round(data.current.aqi)
      const pm25 =
        data.current.pm25 !== null ? data.current.pm25.toFixed(1) : '-'
      new window.Notification(`Airis · Update ${slotInfo.slotLabel}`, {
        body: `${locationShort}: ${aqi} AQI (${data.current.indicator}) · PM2.5 ${pm25} µg/m³`,
        tag: `airis-${slotInfo.slotKey}`,
      })
      window.localStorage.setItem(LAST_DESKTOP_SLOT_KEY, slotInfo.slotKey)
    } catch {
      // Abaikan jika browser memblokir pembuatan notifikasi
    }
  }, [
    browserSupported,
    data.current.aqi,
    data.current.indicator,
    data.current.pm25,
    desktopEnabled,
    locationShort,
    slotInfo.slotKey,
    slotInfo.slotLabel,
  ])

  const unreadCount = useMemo(
    () => notifications.filter((item) => !readIds.has(item.id)).length,
    [notifications, readIds],
  )

  const visibleNotifications = useMemo(() => {
    if (activeFilter === 'alert') {
      return notifications.filter((item) => item.kind === 'alert')
    }
    return notifications
  }, [activeFilter, notifications])

  const markAllRead = () => {
    const next = new Set(readIds)
    notifications.forEach((item) => next.add(item.id))
    setReadIds(next)
    saveReadIds(next)
  }

  const markSingleRead = (id: string) => {
    if (readIds.has(id)) return
    const next = new Set(readIds)
    next.add(id)
    setReadIds(next)
    saveReadIds(next)
  }

  const handleToggleDesktopNotif = async () => {
    setDesktopStatusNote(null)
    if (!browserSupported) {
      setDesktopStatusNote('Browser tidak mendukung notifikasi desktop.')
      return
    }

    if (desktopEnabled) {
      setDesktopEnabled(false)
      try {
        window.localStorage.setItem(DESKTOP_ENABLED_KEY, 'false')
      } catch {
        // Abaikan
      }
      return
    }

    let permission = window.Notification.permission
    if (permission === 'default') {
      permission = await window.Notification.requestPermission()
    }

    if (permission !== 'granted') {
      setDesktopEnabled(false)
      setDesktopStatusNote('Izin notifikasi ditolak di pengaturan browser.')
      return
    }

    setDesktopEnabled(true)
    try {
      window.localStorage.setItem(DESKTOP_ENABLED_KEY, 'true')
      window.localStorage.setItem(LAST_DESKTOP_SLOT_KEY, slotInfo.slotKey)
      const aqi =
        data.current.aqi !== null ? Math.round(data.current.aqi) : '-'
      new window.Notification(`Airis · Laporan ${slotInfo.slotLabel}`, {
        body: `Notifikasi 3 jam aktif. ${locationShort} saat ini ${aqi} AQI (${data.current.indicator}).`,
        tag: `airis-welcome-${slotInfo.slotKey}`,
      })
    } catch {
      // Abaikan
    }
  }

  const renderKindIcon = (kind: NotificationKind, color: string) => {
    const iconProps = {
      className: 'h-3.5 w-3.5 shrink-0',
      strokeWidth: 2,
      style: { color },
      'aria-hidden': true as const,
    }
    if (kind === 'alert') return <AlertTriangle {...iconProps} />
    if (kind === 'slot') return <Clock {...iconProps} />
    if (kind === 'city') return <Sparkles {...iconProps} />
    return <Wind {...iconProps} />
  }

  return (
    <div ref={containerRef} className="relative">
      <motion.button
        type="button"
        whileTap={TAP_PRESS}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`Notifikasi kualitas udara${
          unreadCount > 0 ? `, ${unreadCount} belum dibaca` : ''
        }`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Notifikasi & Laporan Harian"
        className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
          isOpen ? 'bg-[#0F172A]/8' : 'hover:bg-[#0F172A]/6'
        }`}
      >
        {desktopEnabled ? (
          <BellRing
            className="h-[19px] w-[19px]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        ) : (
          <Bell
            className="h-[19px] w-[19px]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}

        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-[#EF4444] ring-2 ring-white/90"
          />
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-label="Pusat Notifikasi Airis"
            initial={
              shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.96 }
            }
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={GLASS_POPOVER_STYLE}
            className="pointer-events-auto absolute top-full right-0 z-[1250] mt-2.5 w-[min(calc(100vw-2rem),370px)] overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/60 bg-white/30 px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-[-0.015em] text-[#0F172A]">
                  Notifikasi
                </h3>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount} baru
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F766E] transition-colors hover:bg-white/60"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tandai dibaca</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-white/55 bg-white/25 px-4 py-2">
              <div className="inline-flex rounded-full border border-white/65 bg-white/40 p-0.5">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'alert', label: 'Peringatan' },
                  ] as const
                ).map((tab) => {
                  const isActive = activeFilter === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveFilter(tab.id)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-white/90 text-[#0F172A] shadow-2xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              <span className="text-[10px] font-medium text-[#475569] tabular-nums">
                Slot {slotInfo.slotLabel}
              </span>
            </div>

            <div className="max-h-[340px] divide-y divide-white/50 overflow-y-auto">
              {visibleNotifications.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Tidak ada peringatan aktif
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Kualitas udara di {locationShort} masih dalam batas aman.
                  </p>
                </div>
              ) : (
                visibleNotifications.map((item) => {
                  const isUnread = !readIds.has(item.id)
                  const isClickable = Boolean(item.city && onSelectCity)

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        markSingleRead(item.id)
                        if (item.city && onSelectCity) {
                          onSelectCity(item.city)
                          setIsOpen(false)
                        }
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                        isClickable
                          ? 'cursor-pointer hover:bg-white/60'
                          : 'cursor-default hover:bg-white/40'
                      } ${isUnread ? 'bg-white/38' : 'bg-transparent'}`}
                    >
                      <span
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-white/85 bg-white/75 shadow-2xs"
                        aria-hidden="true"
                      >
                        {renderKindIcon(item.kind, item.accentColor)}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-[#0F172A]">
                            {item.title}
                          </p>
                          {isUnread && (
                            <span
                              aria-hidden="true"
                              className="airis-aura-dot !h-1.5 !w-1.5 shrink-0"
                              style={
                                {
                                  '--aura-color': item.accentColor,
                                } as CSSProperties
                              }
                            />
                          )}
                        </div>

                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#334155]">
                          {item.message}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-medium text-[#64748B] tabular-nums">
                            {item.meta}
                          </span>
                          {isClickable && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0F766E]">
                              <span>Lihat</span>
                              <ChevronRight
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            <div className="border-t border-white/60 bg-white/35 px-4 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#0F172A]">
                    Notifikasi Desktop (Tiap 3 Jam)
                  </p>
                  <p className="text-[10px] text-[#475569]">
                    {desktopStatusNote ??
                      (desktopEnabled
                        ? `Aktif · update berikutnya ${slotInfo.nextSlotLabel}`
                        : 'Kirim ringkasan udara saat tab Airis terbuka')}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={desktopEnabled}
                  aria-label="Aktifkan notifikasi desktop setiap 3 jam"
                  onClick={handleToggleDesktopNotif}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    desktopEnabled ? 'bg-[#0F766E]' : 'bg-[#CBD5E1]/90'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                      desktopEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}