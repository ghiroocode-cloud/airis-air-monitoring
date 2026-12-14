import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUp, ExternalLink, Info, X } from 'lucide-react'
import { type CSSProperties, useEffect, useState } from 'react'
import { AirisLogo } from './AirisLogo'

interface OverviewFooterProps {
  onOpenMap: () => void
  onResetToDefault: () => void
}

type InfoTab = 'aqi' | 'pp22' | 'who' | 'api'

const INFO_TABS: { id: InfoTab; label: string }[] = [
  { id: 'aqi', label: 'Indeks US AQI' },
  { id: 'pp22', label: 'PP No. 22/2021' },
  { id: 'who', label: 'Pedoman WHO' },
  { id: 'api', label: 'Sumber Data API' },
]

const AQI_SCALE_ROWS = [
  {
    range: '0 - 50',
    label: 'Baik',
    color: '#22C55E',
    desc: 'Udara bersih dengan risiko polusi sangat rendah.',
  },
  {
    range: '51 - 100',
    label: 'Sedang',
    color: '#EAB308',
    desc: 'Masih dapat diterima, kelompok sensitif perlu waspada.',
  },
  {
    range: '101 - 150',
    label: 'Sensitif',
    color: '#F97316',
    desc: 'Anak, lansia, dan penderita asma sebaiknya kurangi aktivitas luar.',
  },
  {
    range: '151 - 200',
    label: 'Tidak Sehat',
    color: '#DC2626',
    desc: 'Berdampak bagi masyarakat umum, disarankan memakai masker.',
  },
  {
    range: '201+',
    label: 'Sangat Tidak Sehat / Bahaya',
    color: '#9333EA',
    desc: 'Tingkat polusi tinggi, batasi aktivitas di luar ruangan.',
  },
] as const

const PP22_ROWS = [
  { param: 'PM2.5', period: '24 Jam', limit: '55 µg/m³' },
  { param: 'PM10', period: '24 Jam', limit: '75 µg/m³' },
  { param: 'CO', period: '1 Jam', limit: '10.000 µg/m³' },
  { param: 'NO₂', period: '1 Jam', limit: '200 µg/m³' },
] as const

const WHO_ROWS = [
  { param: 'PM2.5', period: '24 Jam', limit: '15 µg/m³' },
  { param: 'PM10', period: '24 Jam', limit: '45 µg/m³' },
  { param: 'NO₂', period: '24 Jam', limit: '25 µg/m³' },
  { param: 'CO', period: '24 Jam', limit: '4.000 µg/m³' },
] as const

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

export function OverviewFooter({
  onOpenMap,
  onResetToDefault,
}: OverviewFooterProps) {
  const shouldReduceMotion = useReducedMotion()
  const [activeInfoTab, setActiveInfoTab] = useState<InfoTab | null>(null)

  useEffect(() => {
    if (!activeInfoTab) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveInfoTab(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeInfoTab])

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleResetAndTop = () => {
    onResetToDefault()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <footer className="mt-10 border-t border-[#E5E7EB] bg-[#FFFFFF]">
        <div className="mx-auto w-full max-w-[1220px] px-4 pt-12 pb-8 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-6">
              <AirisLogo size="sm" onClick={handleResetAndTop} />

              <p className="max-w-sm text-sm leading-relaxed text-[#64748B]">
                Pemantauan kualitas udara waktu nyata berbasis data API untuk
                FMIPA UGM, Yogyakarta, dan berbagai kota di dunia.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveInfoTab('aqi')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2 text-xs font-medium text-[#334155] transition-colors hover:border-[#CBD5E1] hover:bg-white hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <Info
                    className="h-3.5 w-3.5 shrink-0 text-[#0F766E]"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  <span>Standar: US AQI · °C · µg/m³</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-semibold text-[#0F172A]">Navigasi</h3>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#64748B]">
                <li>
                  <button
                    type="button"
                    onClick={onOpenMap}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Peta Kualitas Udara
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('detail-metrics')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    6 Parameter Udara
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('prakiraan-30-hari')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Prakiraan 30 Hari
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('peringkat-kota')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Peringkat Kota
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('direktori-kota')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Direktori Wilayah
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Standar &amp; Data
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#64748B]">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoTab('aqi')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Indeks US AQI
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoTab('pp22')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Baku Mutu PP No. 22/2021
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoTab('who')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Pedoman WHO
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoTab('api')}
                    className="cursor-pointer transition-colors hover:text-[#0F172A]"
                  >
                    Sumber Data API
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#F1F5F9] pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center">
            <p>© 2026 Airis · FMIPA Universitas Gadjah Mada</p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="inline-flex items-center gap-2 font-medium text-[#0F172A]">
                <span
                  aria-hidden="true"
                  className="airis-aura-dot !h-2 !w-2"
                  style={{ '--aura-color': '#22C55E' } as CSSProperties}
                />
                <span>Data API Aktif</span>
              </span>

              <span aria-hidden="true" className="text-[#CBD5E1]">
                ·
              </span>

              <button
                type="button"
                onClick={handleResetAndTop}
                className="cursor-pointer transition-colors hover:text-[#0F172A]"
              >
                Yogyakarta, Indonesia
              </button>

              <span aria-hidden="true" className="text-[#CBD5E1]">
                ·
              </span>

              <button
                type="button"
                onClick={handleScrollTop}
                className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0F172A] transition-colors hover:text-[#0F766E]"
              >
                <span>Kembali ke Atas</span>
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {activeInfoTab && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setActiveInfoTab(null)}
            className="fixed inset-0 z-[1300] flex items-center justify-center bg-[#0F172A]/25 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Panduan Standar dan Sumber Data Airis"
          >
            <motion.div
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, y: 12, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 8, scale: 0.97 }
              }
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/85 bg-white/92 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7EB]/80 px-5 py-4">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Standar &amp; Sumber Data
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Acuan perhitungan indeks kualitas udara di Airis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveInfoTab(null)}
                  aria-label="Tutup panduan"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-[#F1F5F9] bg-[#F8FAFC]/80 px-5 py-2.5">
                {INFO_TABS.map((tab) => {
                  const isActive = activeInfoTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveInfoTab(tab.id)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#0F172A] text-white'
                          : 'text-[#64748B] hover:bg-white hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              <div className="p-5 text-xs leading-relaxed text-[#334155]">
                {activeInfoTab === 'aqi' && (
                  <div className="space-y-2.5">
                    <p className="text-[#475569]">
                      Airis memakai skala US AQI (0 sampai 500) yang dihitung
                      dari konsentrasi polutan utama, terutama partikulat halus
                      PM2.5.
                    </p>
                    <div className="divide-y divide-[#F1F5F9] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
                      {AQI_SCALE_ROWS.map((row) => (
                        <div
                          key={row.range}
                          className="flex items-start gap-3 px-3.5 py-2.5"
                        >
                          <span
                            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: row.color }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#0F172A]">
                                {row.label}
                              </span>
                              <span className="font-semibold text-[#475569] tabular-nums">
                                {row.range}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {row.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeInfoTab === 'pp22' && (
                  <div className="space-y-3">
                    <p className="text-[#475569]">
                      Ambang batas nasional mengacu pada Baku Mutu Udara Ambien
                      Lampiran VII PP No. 22 Tahun 2021.
                    </p>
                    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
                      <div className="grid grid-cols-3 border-b border-[#F1F5F9] bg-[#F8FAFC] px-3.5 py-2 text-[11px] font-semibold text-[#64748B]">
                        <span>Parameter</span>
                        <span>Waktu Ukur</span>
                        <span className="text-right">Baku Mutu</span>
                      </div>
                      <div className="divide-y divide-[#F1F5F9]">
                        {PP22_ROWS.map((row) => (
                          <div
                            key={row.param}
                            className="grid grid-cols-3 px-3.5 py-2.5 tabular-nums"
                          >
                            <span className="font-semibold text-[#0F172A]">
                              {row.param}
                            </span>
                            <span className="text-[#64748B]">{row.period}</span>
                            <span className="text-right font-semibold text-[#0F172A]">
                              {row.limit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeInfoTab === 'who' && (
                  <div className="space-y-3">
                    <p className="text-[#475569]">
                      Pedoman kualitas udara global WHO 2021 menetapkan batas
                      paparan yang lebih ketat untuk melindungi kesehatan jangka
                      panjang.
                    </p>
                    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
                      <div className="grid grid-cols-3 border-b border-[#F1F5F9] bg-[#F8FAFC] px-3.5 py-2 text-[11px] font-semibold text-[#64748B]">
                        <span>Parameter</span>
                        <span>Waktu Ukur</span>
                        <span className="text-right">Batas WHO</span>
                      </div>
                      <div className="divide-y divide-[#F1F5F9]">
                        {WHO_ROWS.map((row) => (
                          <div
                            key={row.param}
                            className="grid grid-cols-3 px-3.5 py-2.5 tabular-nums"
                          >
                            <span className="font-semibold text-[#0F172A]">
                              {row.param}
                            </span>
                            <span className="text-[#64748B]">{row.period}</span>
                            <span className="text-right font-semibold text-[#0F766E]">
                              {row.limit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeInfoTab === 'api' && (
                  <div className="space-y-3">
                    <p className="text-[#475569]">
                      Seluruh data kualitas udara, cuaca, pencarian lokasi, dan
                      peta diambil secara langsung dari layanan terbuka berikut.
                    </p>
                    <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-white p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#0F172A]">
                            Open-Meteo Air Quality &amp; Weather API
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            Model atmosfer CAMS Global, suhu, kelembapan, dan
                            prakiraan jam-jaman.
                          </p>
                        </div>
                        <a
                          href="https://open-meteo.com/en/docs/air-quality-api"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          <span>Docs</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>

                      <div className="border-t border-[#F1F5F9] pt-2.5">
                        <p className="font-semibold text-[#0F172A]">
                          OpenStreetMap &amp; CARTO Voyager
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          Lapisan peta interaktif dan geokoding koordinat
                          wilayah.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}