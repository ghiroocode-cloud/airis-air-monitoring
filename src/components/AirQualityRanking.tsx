import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDown,
  ArrowUpRight,
  Droplets,
  Gauge,
  Loader2,
  MapPin,
  Search,
  Thermometer,
  Wind,
  X,
} from 'lucide-react'
import {
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  type CityAirSummary,
  getAqiVisualMeta,
} from '../data/cityDirectory'
import { SegmentedToggle } from './SegmentedToggle'

interface AirQualityRankingProps {
  cities: CityAirSummary[]
  onSelectCity: (city: CityAirSummary) => void
}

type ScopeTab = 'dunia' | 'indonesia'

interface SearchSuggestion {
  id: number
  name: string
  sublabel: string
  country: string
  countryCode: string
  lat: number
  lon: number
  catalogCity?: CityAirSummary
}

interface CitySummarySnapshot {
  aqi: number | null
  pm25: number | null
  pm10: number | null
  co: number | null
  no2: number | null
  temperature: number | null
  humidity: number | null
}

interface GeoApiResultItem {
  id: number
  name: string
  admin1?: string
  country?: string
  country_code?: string
  latitude: number
  longitude: number
}

const SCOPE_OPTIONS: { value: ScopeTab; label: string }[] = [
  { value: 'dunia', label: 'Dunia' },
  { value: 'indonesia', label: 'Indonesia' },
]

function getAqiHexColor(aqi: number): string {
  if (aqi <= 50) return '#22C55E'
  if (aqi <= 100) return '#EAB308'
  if (aqi <= 150) return '#F97316'
  if (aqi <= 200) return '#DC2626'
  return '#9333EA'
}

function getAqiAdvice(aqi: number): string {
  if (aqi <= 50) {
    return 'Udara bersih dan aman untuk aktivitas di luar ruangan.'
  }
  if (aqi <= 100) {
    return 'Kualitas udara cukup baik. Kelompok sensitif sebaiknya memantau kondisi saat beraktivitas lama di luar.'
  }
  if (aqi <= 150) {
    return 'Anak-anak, lansia, dan penderita asma sebaiknya mengurangi aktivitas berat di luar ruangan.'
  }
  if (aqi <= 200) {
    return 'Udara kurang sehat. Disarankan memakai masker saat beraktivitas di luar ruangan.'
  }
  return 'Tingkat polusi sangat tinggi. Kurangi aktivitas di luar ruangan dan tutup ventilasi.'
}

function toCityAirSummary(
  suggestion: SearchSuggestion,
  snapshot: CitySummarySnapshot | null,
): CityAirSummary {
  if (suggestion.catalogCity) {
    return {
      ...suggestion.catalogCity,
      aqi:
        typeof snapshot?.aqi === 'number'
          ? Math.round(snapshot.aqi)
          : suggestion.catalogCity.aqi,
      pm25:
        typeof snapshot?.pm25 === 'number'
          ? Number(snapshot.pm25.toFixed(1))
          : suggestion.catalogCity.pm25,
    }
  }

  const aqi = typeof snapshot?.aqi === 'number' ? Math.round(snapshot.aqi) : 50
  const pm25 =
    typeof snapshot?.pm25 === 'number' ? Number(snapshot.pm25.toFixed(1)) : 12

  return {
    id: suggestion.id,
    name: suggestion.name,
    directoryName: suggestion.name,
    sublabel: suggestion.sublabel,
    country: suggestion.country,
    countryCode: suggestion.countryCode || 'id',
    region: suggestion.countryCode === 'id' ? 'indonesia' : 'asia',
    lat: suggestion.lat,
    lon: suggestion.lon,
    fallbackAqi: aqi,
    fallbackPm25: pm25,
    aqi,
    pm25,
  }
}

export function AirQualityRanking({
  cities,
  onSelectCity,
}: AirQualityRankingProps) {
  const shouldReduceMotion = useReducedMotion()
  const searchBoxRef = useRef<HTMLDivElement>(null)

  const [scope, setScope] = useState<ScopeTab>('indonesia')
  const [query, setQuery] = useState('')
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [remoteResults, setRemoteResults] = useState<SearchSuggestion[]>([])
  const [isSearchingRemote, setIsSearchingRemote] = useState(false)

  const [inspectedCity, setInspectedCity] = useState<SearchSuggestion | null>(
    null,
  )
  const [summaryData, setSummaryData] = useState<CitySummarySnapshot | null>(
    null,
  )
  const [isLoadingSummary, setIsLoadingSummary] = useState(false)

  const fmipaCity = useMemo(
    () => cities.find((c) => c.isDefault) ?? cities[0],
    [cities],
  )

  const scopePool = useMemo(() => {
    if (scope === 'indonesia') {
      return cities.filter((c) => c.region === 'indonesia')
    }
    return cities
  }, [cities, scope])

  const highestRanking = useMemo(() => {
    const sorted = [...scopePool].sort((a, b) => b.aqi - a.aqi)
    const topFive = sorted.slice(0, 5)
    const userIndex = fmipaCity
      ? sorted.findIndex((c) => c.id === fmipaCity.id)
      : -1
    const pinnedUser =
      fmipaCity && userIndex >= 5
        ? { city: fmipaCity, rank: userIndex + 1 }
        : null
    return { items: topFive, pinnedUser, total: sorted.length }
  }, [scopePool, fmipaCity])

  const cleanestRanking = useMemo(() => {
    const sorted = [...scopePool].sort((a, b) => a.aqi - b.aqi)
    const topFive = sorted.slice(0, 5)
    const userIndex = fmipaCity
      ? sorted.findIndex((c) => c.id === fmipaCity.id)
      : -1
    const pinnedUser =
      fmipaCity && userIndex >= 5
        ? { city: fmipaCity, rank: userIndex + 1 }
        : null
    return { items: topFive, pinnedUser, total: sorted.length }
  }, [scopePool, fmipaCity])

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const localSuggestions = useMemo<SearchSuggestion[]>(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return []

    return cities
      .filter(
        (c) =>
          c.name.toLowerCase().includes(trimmed) ||
          c.directoryName.toLowerCase().includes(trimmed) ||
          c.sublabel.toLowerCase().includes(trimmed) ||
          c.country.toLowerCase().includes(trimmed),
      )
      .slice(0, 5)
      .map((c) => ({
        id: c.id,
        name: c.name,
        sublabel: c.sublabel,
        country: c.country,
        countryCode: c.countryCode,
        lat: c.lat,
        lon: c.lon,
        catalogCity: c,
      }))
  }, [cities, query])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setRemoteResults([])
      setIsSearchingRemote(false)
      return
    }

    const controller = new AbortController()
    setIsSearchingRemote(true)

    const timer = window.setTimeout(async () => {
      try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          trimmed,
        )}&count=5&language=id&format=json`
        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) {
          setRemoteResults([])
          return
        }
        const json: { results?: GeoApiResultItem[] } = await res.json()
        const mapped: SearchSuggestion[] = (json.results ?? []).map((item) => ({
          id: item.id,
          name: item.name,
          sublabel: item.admin1 || item.country || 'Wilayah',
          country: item.country || '',
          countryCode: (item.country_code || '').toLowerCase(),
          lat: item.latitude,
          lon: item.longitude,
        }))
        setRemoteResults(mapped)
      } catch {
        if (!controller.signal.aborted) {
          setRemoteResults([])
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingRemote(false)
        }
      }
    }, 280)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const mergedSuggestions = useMemo(() => {
    const seen = new Set(
      localSuggestions.map((item) => item.name.toLowerCase()),
    )
    const uniqueRemote = remoteResults.filter(
      (item) => !seen.has(item.name.toLowerCase()),
    )
    return [...localSuggestions, ...uniqueRemote].slice(0, 6)
  }, [localSuggestions, remoteResults])

  useEffect(() => {
    if (!inspectedCity) {
      setSummaryData(null)
      setIsLoadingSummary(false)
      return
    }

    const controller = new AbortController()
    setIsLoadingSummary(true)

    if (inspectedCity.catalogCity) {
      setSummaryData({
        aqi: inspectedCity.catalogCity.aqi,
        pm25: inspectedCity.catalogCity.pm25,
        pm10: null,
        co: null,
        no2: null,
        temperature: null,
        humidity: null,
      })
    } else {
      setSummaryData(null)
    }

    async function fetchCitySummary(target: SearchSuggestion) {
      try {
        const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${target.lat}&longitude=${target.lon}&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide`
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${target.lat}&longitude=${target.lon}&current=temperature_2m,relative_humidity_2m`

        const [aqRes, weatherRes] = await Promise.all([
          fetch(aqUrl, { signal: controller.signal }),
          fetch(weatherUrl, { signal: controller.signal }),
        ])

        const aqJson = aqRes.ok ? await aqRes.json() : null
        const weatherJson = weatherRes.ok ? await weatherRes.json() : null

        const aq = aqJson?.current ?? {}
        const wx = weatherJson?.current ?? {}

        setSummaryData({
          aqi:
            typeof aq.us_aqi === 'number'
              ? Math.round(aq.us_aqi)
              : (target.catalogCity?.aqi ?? null),
          pm25:
            typeof aq.pm2_5 === 'number'
              ? Number(aq.pm2_5.toFixed(1))
              : (target.catalogCity?.pm25 ?? null),
          pm10:
            typeof aq.pm10 === 'number' ? Number(aq.pm10.toFixed(1)) : null,
          co:
            typeof aq.carbon_monoxide === 'number'
              ? Math.round(aq.carbon_monoxide)
              : null,
          no2:
            typeof aq.nitrogen_dioxide === 'number'
              ? Number(aq.nitrogen_dioxide.toFixed(1))
              : null,
          temperature:
            typeof wx.temperature_2m === 'number'
              ? Number(wx.temperature_2m.toFixed(1))
              : null,
          humidity:
            typeof wx.relative_humidity_2m === 'number'
              ? Math.round(wx.relative_humidity_2m)
              : null,
        })
      } catch {
        // Pertahankan nilai awal dari katalog bila permintaan gagal atau dibatalkan
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingSummary(false)
        }
      }
    }

    void fetchCitySummary(inspectedCity)
    return () => controller.abort()
  }, [inspectedCity])

  const handleSelectSuggestion = (item: SearchSuggestion) => {
    setInspectedCity(item)
    setQuery(item.name)
    setIsDropdownOpen(false)
  }

  const handleScrollToDirectory = () => {
    const target = document.getElementById('direktori-kota')
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const fmipaMeta = fmipaCity ? getAqiVisualMeta(fmipaCity.aqi) : null

  return (
    <section
      id="peringkat-kota"
      aria-label="Peringkat Kualitas Udara"
      className="scroll-mt-24 py-10"
    >
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#0F172A] sm:text-[28px]">
            Peringkat Kualitas Udara
          </h2>
          <p className="mt-1.5 text-sm text-[#64748B]">
            {scope === 'indonesia'
              ? 'Perbandingan indeks US AQI langsung di berbagai kota dan wilayah Indonesia.'
              : 'Perbandingan indeks US AQI langsung di kota-kota utama dunia dan Indonesia.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedToggle
            options={SCOPE_OPTIONS}
            value={scope}
            onChange={setScope}
            layoutId="ranking-scope-thumb"
            ariaLabel="Cakupan Peringkat"
          />

          <div ref={searchBoxRef} className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value)
                setIsDropdownOpen(true)
              }}
              placeholder="Cari kota..."
              aria-label="Cari kota"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pr-8 pl-9 text-xs text-[#0F172A] transition-colors placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setRemoteResults([])
                  setIsDropdownOpen(false)
                }}
                aria-label="Hapus pencarian kota"
                className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <AnimatePresence>
              {isDropdownOpen && query.trim().length > 0 && (
                <motion.div
                  initial={
                    shouldReduceMotion
                      ? false
                      : { opacity: 0, y: 6, scale: 0.98 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 4, scale: 0.98 }
                  }
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="airis-glass-panel absolute top-full right-0 left-0 z-40 mt-2 overflow-hidden rounded-2xl ring-1 ring-[#0F172A]/8"
                >
                  <div className="flex items-center justify-between border-b border-white/60 bg-white/40 px-3.5 py-2 text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">
                    <span>Pilih kota</span>
                    {isSearchingRemote && (
                      <Loader2
                        className="h-3 w-3 animate-spin text-[#0F766E]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {mergedSuggestions.length === 0 ? (
                    <div className="px-4 py-4 text-center text-xs text-[#64748B]">
                      {isSearchingRemote
                        ? 'Mencari kota...'
                        : 'Kota tidak ditemukan. Coba nama kota lain.'}
                    </div>
                  ) : (
                    <ul className="max-h-64 divide-y divide-[#E5E7EB]/60 overflow-y-auto bg-white/65">
                      {mergedSuggestions.map((item) => {
                        const catalogMeta = item.catalogCity
                          ? getAqiVisualMeta(item.catalogCity.aqi)
                          : null
                        return (
                          <li key={`${item.id}-${item.name}`}>
                            <button
                              type="button"
                              onClick={() => handleSelectSuggestion(item)}
                              className="flex w-full cursor-pointer items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-white/95"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                {item.countryCode ? (
                                  <img
                                    src={`https://flagcdn.com/w40/${item.countryCode}.png`}
                                    alt=""
                                    className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-black/10"
                                  />
                                ) : (
                                  <MapPin
                                    className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
                                    aria-hidden="true"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-[#0F172A]">
                                    {item.name}
                                  </p>
                                  <p className="truncate text-[11px] text-[#64748B]">
                                    {item.sublabel}
                                    {item.country &&
                                    item.country !== item.sublabel
                                      ? ` · ${item.country}`
                                      : ''}
                                  </p>
                                </div>
                              </div>

                              {item.catalogCity && catalogMeta ? (
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${catalogMeta.badgeClass}`}
                                >
                                  {item.catalogCity.aqi}
                                </span>
                              ) : (
                                <span className="shrink-0 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                                  Cek AQI
                                </span>
                              )}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {inspectedCity && (
          <motion.div
            key={inspectedCity.id}
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, height: 0, marginBottom: 0 }
            }
            animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, height: 0, marginBottom: 0 }
            }
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <CitySummaryBox
              city={inspectedCity}
              snapshot={summaryData}
              isLoading={isLoadingSummary}
              fmipaCity={fmipaCity}
              onClose={() => setInspectedCity(null)}
              onOpenDashboard={() => {
                onSelectCity(toCityAirSummary(inspectedCity, summaryData))
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-6 lg:grid-cols-2">
        <RankingCard
          scope={scope}
          title="Polusi Tertinggi"
          columnLabel={scope === 'indonesia' ? 'Kota / Wilayah' : 'Kota'}
          items={highestRanking.items}
          pinnedUser={highestRanking.pinnedUser}
          totalInScope={highestRanking.total}
          onSelectCity={onSelectCity}
        />
        <RankingCard
          scope={scope}
          title="Udara Terbersih"
          columnLabel={scope === 'indonesia' ? 'Kota / Wilayah' : 'Kota'}
          items={cleanestRanking.items}
          pinnedUser={cleanestRanking.pinnedUser}
          totalInScope={cleanestRanking.total}
          onSelectCity={onSelectCity}
        />
      </div>

      {fmipaCity && fmipaMeta && (
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-5 py-3.5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            <span className="text-[#475569]">
              Lokasi Anda:{' '}
              <strong className="font-semibold text-[#0F172A]">
                FMIPA UGM, Sleman, Yogyakarta
              </strong>
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${fmipaMeta.pillClass}`}
            >
              {fmipaCity.aqi} · {fmipaMeta.label}
            </span>
            <span className="text-xs text-[#64748B] tabular-nums">
              PM2.5 {fmipaCity.pm25.toFixed(1)} µg/m³
            </span>
          </div>

          <button
            type="button"
            onClick={handleScrollToDirectory}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:text-[#0F766E] sm:text-sm"
          >
            <span>Lihat Direktori 35+ Kota</span>
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  )
}

interface CitySummaryBoxProps {
  city: SearchSuggestion
  snapshot: CitySummarySnapshot | null
  isLoading: boolean
  fmipaCity?: CityAirSummary
  onClose: () => void
  onOpenDashboard: () => void
}

function CitySummaryBox({
  city,
  snapshot,
  isLoading,
  fmipaCity,
  onClose,
  onOpenDashboard,
}: CitySummaryBoxProps) {
  const aqiVal = snapshot?.aqi ?? null
  const meta = aqiVal !== null ? getAqiVisualMeta(aqiVal) : null
  const auraHex = aqiVal !== null ? getAqiHexColor(aqiVal) : '#94A3B8'

  const diffText = useMemo(() => {
    if (aqiVal === null || !fmipaCity) return null
    if (city.catalogCity?.isDefault) return 'Lokasi acuan Anda saat ini.'
    const diff = aqiVal - fmipaCity.aqi
    if (Math.abs(diff) <= 3) {
      return `Setara dengan FMIPA UGM (${fmipaCity.aqi} AQI)`
    }
    if (diff < 0) {
      return `Lebih bersih ${Math.abs(diff)} poin AQI dari FMIPA UGM (${fmipaCity.aqi})`
    }
    return `Lebih tinggi ${diff} poin AQI dari FMIPA UGM (${fmipaCity.aqi})`
  }, [aqiVal, fmipaCity, city.catalogCity?.isDefault])

  const metrics = [
    {
      label: 'PM2.5',
      value:
        snapshot?.pm25 !== null && snapshot?.pm25 !== undefined
          ? `${snapshot.pm25}`
          : '-',
      unit: 'µg/m³',
      icon: Wind,
    },
    {
      label: 'PM10',
      value:
        snapshot?.pm10 !== null && snapshot?.pm10 !== undefined
          ? `${snapshot.pm10}`
          : '-',
      unit: 'µg/m³',
      icon: Wind,
    },
    {
      label: 'CO',
      value:
        snapshot?.co !== null && snapshot?.co !== undefined
          ? `${snapshot.co}`
          : '-',
      unit: 'µg/m³',
      icon: Gauge,
    },
    {
      label: 'NO₂',
      value:
        snapshot?.no2 !== null && snapshot?.no2 !== undefined
          ? `${snapshot.no2}`
          : '-',
      unit: 'µg/m³',
      icon: Gauge,
    },
    {
      label: 'Suhu',
      value:
        snapshot?.temperature !== null && snapshot?.temperature !== undefined
          ? `${snapshot.temperature}`
          : '-',
      unit: '°C',
      icon: Thermometer,
    },
    {
      label: 'Kelembapan',
      value:
        snapshot?.humidity !== null && snapshot?.humidity !== undefined
          ? `${snapshot.humidity}`
          : '-',
      unit: '%',
      icon: Droplets,
    },
  ]

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-gradient-to-br from-[#F8FAFC] via-white to-[#F0FDFA]/60 p-5 shadow-[0_12px_30px_-12px_rgba(15,23,42,0.12)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {city.countryCode ? (
            <img
              src={`https://flagcdn.com/w40/${city.countryCode}.png`}
              alt=""
              className="h-5 w-7 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#475569]">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold tracking-[-0.02em] text-[#0F172A]">
              {city.name}
            </h3>
            <p className="truncate text-xs text-[#64748B]">
              {city.sublabel}
              {city.country && city.country !== city.sublabel
                ? ` · ${city.country}`
                : ''}{' '}
              <span className="text-[#CBD5E1]">•</span>{' '}
              <span className="tabular-nums">
                {city.lat.toFixed(3)}, {city.lon.toFixed(3)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B]"
          >
            <span>Buka di Dashboard</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail kota"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-[#64748B] uppercase">
                Indeks US AQI
              </p>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                {aqiVal !== null ? (
                  <>
                    <span className="text-4xl font-bold tracking-[-0.03em] text-[#0F172A] tabular-nums">
                      {aqiVal}
                    </span>
                    {meta && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.pillClass}`}
                      >
                        <span
                          aria-hidden="true"
                          className="airis-aura-dot !h-1.5 !w-1.5"
                          style={{ '--aura-color': auraHex } as CSSProperties}
                        />
                        {meta.label}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm text-[#64748B]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
                    Memuat data udara...
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 border-t border-[#F1F5F9] pt-3">
            {aqiVal !== null && (
              <p className="text-xs leading-relaxed text-[#334155]">
                {getAqiAdvice(aqiVal)}
              </p>
            )}
            {diffText && (
              <p className="text-[11px] font-medium text-[#0F766E]">
                {diffText}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:col-span-7">
          {metrics.map((m) => {
            const Icon = m.icon
            const showSkeleton = isLoading && m.value === '-'
            return (
              <div
                key={m.label}
                className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-3"
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
                  <span>{m.label}</span>
                  <Icon className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                </div>
                <div className="mt-2 flex items-baseline gap-1 tabular-nums">
                  {showSkeleton ? (
                    <span className="h-5 w-12 animate-pulse rounded bg-[#F1F5F9]" />
                  ) : (
                    <>
                      <span className="text-lg font-bold text-[#0F172A]">
                        {m.value}
                      </span>
                      {m.value !== '-' && (
                        <span className="text-[11px] font-medium text-[#64748B]">
                          {m.unit}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

interface RankingCardProps {
  scope: ScopeTab
  title: string
  columnLabel: string
  items: CityAirSummary[]
  pinnedUser: { city: CityAirSummary; rank: number } | null
  totalInScope: number
  onSelectCity: (city: CityAirSummary) => void
}

function RankingCard({
  scope,
  title,
  columnLabel,
  items,
  pinnedUser,
  totalInScope,
  onSelectCity,
}: RankingCardProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
      <div className="flex items-center justify-between border-b border-[#F1F5F9] px-6 py-4">
        <h3 className="text-base font-bold text-[#0F172A]">{title}</h3>
        <span className="rounded-md bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#64748B]">
          US AQI
        </span>
      </div>

      <div className="grid grid-cols-[2.25rem_1fr_auto] items-center border-b border-[#F1F5F9] px-6 py-2.5 text-[11px] font-semibold text-[#64748B]">
        <span>#</span>
        <span>{columnLabel}</span>
        <span>AQI</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={scope}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="divide-y divide-[#F1F5F9]"
        >
          {items.map((city, idx) => {
            const meta = getAqiVisualMeta(city.aqi)
            const isHighlighted = Boolean(city.isDefault)
            return (
              <motion.button
                key={city.id}
                type="button"
                initial={shouldReduceMotion ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.25,
                  delay: idx * 0.035,
                  ease: [0.16, 1, 0.3, 1],
                }}
                onClick={() => onSelectCity(city)}
                className={`grid w-full cursor-pointer grid-cols-[2.25rem_1fr_auto] items-center px-6 py-3.5 text-left transition-colors ${
                  isHighlighted
                    ? 'bg-[#FEF9C3]/65 hover:bg-[#FEF9C3]'
                    : 'hover:bg-[#F8FAFC]'
                }`}
              >
                <span className="text-xs font-medium text-[#64748B] tabular-nums">
                  {idx + 1}
                </span>

                <div className="min-w-0 pr-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[#0F172A]">
                      {city.name}
                    </span>
                    {isHighlighted && (
                      <span className="rounded-full bg-[#FDE68A] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                        Lokasi Anda
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-[#64748B]">
                    {city.sublabel}
                  </p>
                </div>

                <span
                  className={`inline-flex min-w-[44px] items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${meta.badgeClass}`}
                >
                  {city.aqi}
                </span>
              </motion.button>
            )
          })}

          {pinnedUser && (
            <button
              type="button"
              onClick={() => onSelectCity(pinnedUser.city)}
              className="grid w-full cursor-pointer grid-cols-[2.25rem_1fr_auto] items-center border-t border-dashed border-[#CBD5E1] bg-[#FEF9C3]/55 px-6 py-3.5 text-left transition-colors hover:bg-[#FEF9C3]/90"
            >
              <span className="text-xs font-semibold text-[#92400E] tabular-nums">
                {pinnedUser.rank}
              </span>

              <div className="min-w-0 pr-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-[#0F172A]">
                    {pinnedUser.city.name}
                  </span>
                  <span className="rounded-full bg-[#FDE68A] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                    Lokasi Anda · #{pinnedUser.rank}/{totalInScope}
                  </span>
                </div>
                <p className="truncate text-xs text-[#64748B]">
                  {pinnedUser.city.sublabel}
                </p>
              </div>

              <span
                className={`inline-flex min-w-[44px] items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                  getAqiVisualMeta(pinnedUser.city.aqi).badgeClass
                }`}
              >
                {pinnedUser.city.aqi}
              </span>
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}