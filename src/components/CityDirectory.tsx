import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useReducedMotion,
} from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import {
  type CityAirSummary,
  getAqiVisualMeta,
} from '../data/cityDirectory'
import { SegmentedToggle } from './SegmentedToggle'

interface CityDirectoryProps {
  cities: CityAirSummary[]
  onSelectCity: (city: CityAirSummary) => void
}

type RegionFilter = 'all' | 'indonesia' | 'asia' | 'eropa' | 'amerika'
type RegionGroupId = Exclude<RegionFilter, 'all'>

interface RegionConfig {
  id: RegionGroupId
  title: string
  tabLabel: string
  headerBg: string
}

const REGION_CONFIGS: RegionConfig[] = [
  {
    id: 'indonesia',
    title: 'Indonesia',
    tabLabel: 'Indonesia',
    headerBg: 'bg-[#DC2626]',
  },
  {
    id: 'asia',
    title: 'Asia',
    tabLabel: 'Asia',
    headerBg: 'bg-[#D97706]',
  },
  {
    id: 'eropa',
    title: 'Eropa',
    tabLabel: 'Eropa',
    headerBg: 'bg-[#2563EB]',
  },
  {
    id: 'amerika',
    title: 'Amerika & Oseania',
    tabLabel: 'Amerika',
    headerBg: 'bg-[#059669]',
  },
]

const FILTER_OPTIONS: { value: RegionFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'indonesia', label: 'Indonesia' },
  { value: 'asia', label: 'Asia' },
  { value: 'eropa', label: 'Eropa' },
  { value: 'amerika', label: 'Amerika' },
]

function normalizeRegionId(rawRegion: string): RegionGroupId {
  const key = rawRegion.toLowerCase()
  if (key.startsWith('indo')) return 'indonesia'
  if (key.startsWith('asia')) return 'asia'
  if (key.startsWith('eu') || key.startsWith('er')) return 'eropa'
  return 'amerika'
}

function getAqiDotHex(aqi: number): string {
  if (aqi <= 50) return '#22C55E'
  if (aqi <= 100) return '#EAB308'
  if (aqi <= 150) return '#F97316'
  if (aqi <= 200) return '#DC2626'
  return '#9333EA'
}

interface AnimatedDirectoryIntProps {
  value: number
  active: boolean
  delay?: number
  className?: string
}

/**
 * Update angka langsung lewat ref DOM agar tidak memicu re-render saat 38 kota dianimasikan.
 */
function AnimatedDirectoryInt({
  value,
  active,
  delay = 0,
  className = '',
}: AnimatedDirectoryIntProps) {
  const shouldReduceMotion = useReducedMotion()
  const spanRef = useRef<HTMLSpanElement>(null)
  const prevValueRef = useRef<number>(0)
  const hasPlayedRef = useRef<boolean>(false)

  useEffect(() => {
    const el = spanRef.current
    if (!el) return

    if (shouldReduceMotion) {
      el.textContent = String(Math.round(value))
      prevValueRef.current = value
      hasPlayedRef.current = true
      return
    }

    if (!active) {
      el.textContent = '0'
      return
    }

    const from = hasPlayedRef.current ? prevValueRef.current : 0
    const startDelay = hasPlayedRef.current ? 0 : delay
    hasPlayedRef.current = true

    const controls = animate(from, value, {
      duration: 0.75,
      delay: startDelay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(latest) {
        prevValueRef.current = latest
        el.textContent = String(Math.round(latest))
      },
      onComplete() {
        prevValueRef.current = value
        el.textContent = String(Math.round(value))
      },
    })

    return () => {
      controls.stop()
    }
  }, [active, delay, shouldReduceMotion, value])

  return (
    <span ref={spanRef} className={className}>
      {shouldReduceMotion ? Math.round(value) : 0}
    </span>
  )
}

export function CityDirectory({ cities, onSelectCity }: CityDirectoryProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const isRevealed = useInView(sectionRef, { once: true, amount: 0.12 })
  const [activeFilter, setActiveFilter] = useState<RegionFilter>('all')

  const groupedRegions = useMemo(() => {
    return REGION_CONFIGS.map((cfg) => ({
      ...cfg,
      items: cities.filter((c) => normalizeRegionId(String(c.region)) === cfg.id),
    }))
  }, [cities])

  const selectedRegionGroup = useMemo(() => {
    if (activeFilter === 'all') return null
    return groupedRegions.find((g) => g.id === activeFilter) ?? null
  }, [activeFilter, groupedRegions])

  return (
    <section
      id="direktori-kota"
      ref={sectionRef}
      aria-label="Direktori Kualitas Udara"
      className="scroll-mt-24 py-10"
    >
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#0F172A] sm:text-[28px]">
            Direktori Kualitas Udara
          </h2>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Akses cepat pemantauan indeks US AQI di {cities.length} kota
            Indonesia dan dunia.
          </p>
        </div>

        <SegmentedToggle
          options={FILTER_OPTIONS}
          value={activeFilter}
          onChange={setActiveFilter}
          layoutId="directory-region-thumb"
          ariaLabel="Filter wilayah direktori kualitas udara"
          className="w-fit max-w-full overflow-x-auto"
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {activeFilter === 'all' ? (
          <motion.div
            key="all"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={
              isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
            }
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {groupedRegions.map((group, groupIdx) => (
              <motion.div
                key={group.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={
                  isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }
                }
                transition={{
                  duration: 0.4,
                  delay: groupIdx * 0.055,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <button
                  type="button"
                  onClick={() => setActiveFilter(group.id)}
                  title={`Perluas daftar kota ${group.title}`}
                  className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-white transition-opacity hover:opacity-95 ${group.headerBg}`}
                >
                  <span className="text-sm font-bold tracking-[-0.01em]">
                    {group.title}
                  </span>
                  <span className="text-xs font-semibold text-white/90 tabular-nums">
                    {group.items.length}
                  </span>
                </button>

                <div className="divide-y divide-[#F1F5F9]">
                  {group.items.map((city, itemIdx) => {
                    const dotHex = getAqiDotHex(city.aqi)
                    const isHighlighted = Boolean(city.isDefault)
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => onSelectCity(city)}
                        className={`group flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors ${
                          isHighlighted
                            ? 'bg-[#FEF9C3]/65 hover:bg-[#FEF9C3]'
                            : 'bg-white hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={`https://flagcdn.com/w40/${city.countryCode}.png`}
                            alt=""
                            loading="lazy"
                            className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-black/10"
                          />
                          <span className="truncate text-xs font-medium text-[#0F172A] group-hover:text-[#0F766E]">
                            {city.directoryName || city.name}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 tabular-nums">
                          <span
                            aria-hidden="true"
                            className="airis-aura-dot !h-2 !w-2 shrink-0"
                            style={{ '--aura-color': dotHex } as CSSProperties}
                          />
                          <AnimatedDirectoryInt
                            value={city.aqi}
                            active={isRevealed}
                            delay={groupIdx * 0.06 + itemIdx * 0.02}
                            className="w-7 text-right text-xs font-bold text-[#0F172A]"
                          />
                          <ChevronRight
                            className="h-3.5 w-3.5 text-[#CBD5E1] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#64748B]"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          selectedRegionGroup && (
            <motion.div
              key={selectedRegionGroup.id}
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, y: 12, scale: 0.99 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, scale: 0.99 }
              }
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_4px_18px_-6px_rgba(15,23,42,0.06)]"
            >
              <div
                className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-white sm:px-6 ${selectedRegionGroup.headerBg}`}
              >
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-bold tracking-[-0.01em]">
                    {selectedRegionGroup.title}
                  </h3>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold tabular-nums backdrop-blur-xs">
                    {selectedRegionGroup.items.length} Kota
                  </span>
                </div>

                {selectedRegionGroup.items.length > 0 && (
                  <p className="text-xs font-medium text-white/90 tabular-nums">
                    Rata-rata AQI:{' '}
                    <strong className="font-bold text-white">
                      {Math.round(
                        selectedRegionGroup.items.reduce(
                          (acc, c) => acc + c.aqi,
                          0,
                        ) / selectedRegionGroup.items.length,
                      )}
                    </strong>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
                {selectedRegionGroup.items.map((city, idx) => {
                  const dotHex = getAqiDotHex(city.aqi)
                  const meta = getAqiVisualMeta(city.aqi)
                  const isHighlighted = Boolean(city.isDefault)

                  return (
                    <motion.button
                      key={city.id}
                      type="button"
                      initial={
                        shouldReduceMotion ? false : { opacity: 0, y: 10 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.28,
                        delay: idx * 0.03,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={
                        shouldReduceMotion
                          ? undefined
                          : {
                              y: -2,
                              transition: {
                                type: 'spring',
                                stiffness: 380,
                                damping: 26,
                              },
                            }
                      }
                      onClick={() => onSelectCity(city)}
                      className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                        isHighlighted
                          ? 'border-[#FDE68A] bg-[#FEF9C3]/60 hover:bg-[#FEF9C3]/95'
                          : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={`https://flagcdn.com/w40/${city.countryCode}.png`}
                          alt=""
                          loading="lazy"
                          className="h-4 w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-[#0F172A] group-hover:text-[#0F766E]">
                              {city.directoryName || city.name}
                            </span>
                            {isHighlighted && (
                              <span className="rounded-full bg-[#FDE68A] px-2 py-0.5 text-[10px] font-semibold text-[#92400E]">
                                Lokasi Anda
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[#64748B] tabular-nums">
                            {city.sublabel} · PM2.5 {city.pm25.toFixed(1)} µg/m³
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
                        <div className="flex flex-col items-end">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="airis-aura-dot !h-2 !w-2 shrink-0"
                              style={{ '--aura-color': dotHex } as CSSProperties}
                            />
                            <AnimatedDirectoryInt
                              value={city.aqi}
                              active={true}
                              delay={idx * 0.025}
                              className="text-base font-bold text-[#0F172A]"
                            />
                          </div>
                          <span
                            className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.pillClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <ChevronRight
                          className="h-4 w-4 text-[#CBD5E1] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#475569]"
                          aria-hidden="true"
                        />
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </motion.div>
          )
        )}
      </AnimatePresence>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-xs font-medium text-[#64748B]">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="airis-aura-dot !h-2 !w-2"
            style={{ '--aura-color': '#22C55E' } as CSSProperties}
          />
          <span>Baik (0–50)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="airis-aura-dot !h-2 !w-2"
            style={{ '--aura-color': '#EAB308' } as CSSProperties}
          />
          <span>Sedang (51–100)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="airis-aura-dot !h-2 !w-2"
            style={{ '--aura-color': '#DC2626' } as CSSProperties}
          />
          <span>Tidak Sehat (101+)</span>
        </span>
      </div>
    </section>
  )
}