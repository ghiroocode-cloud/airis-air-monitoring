import { motion, useInView, useReducedMotion } from 'framer-motion'
import { useId, useRef } from 'react'
import merapiBg from '../assets/section4-background-bg.webp'
import { getAqiVisualMeta } from '../data/cityDirectory'

interface MerapiBannerProps {
  aqi: number | null
  pm25: number | null
  onOpenMap: () => void
}

function getLeafColors(aqi: number): { top: string; bottom: string } {
  if (aqi <= 50) return { top: '#86EFAC', bottom: '#16A34A' }
  if (aqi <= 100) return { top: '#86EFAC', bottom: '#22C55E' }
  if (aqi <= 150) return { top: '#FDBA74', bottom: '#EA580C' }
  if (aqi <= 200) return { top: '#FCA5A5', bottom: '#DC2626' }
  return { top: '#D8B4FE', bottom: '#9333EA' }
}

const TOP_MIST_GRADIENT = `linear-gradient(
  to bottom,
  rgba(255, 255, 255, 1) 0%,
  rgba(255, 255, 255, 0.96) 14%,
  rgba(255, 255, 255, 0.86) 28%,
  rgba(255, 255, 255, 0.68) 44%,
  rgba(255, 255, 255, 0.44) 60%,
  rgba(255, 255, 255, 0.20) 76%,
  rgba(255, 255, 255, 0.06) 90%,
  rgba(255, 255, 255, 0) 100%
)`

const BOTTOM_MIST_GRADIENT = `linear-gradient(
  to top,
  rgba(255, 255, 255, 1) 0%,
  rgba(255, 255, 255, 0.96) 16%,
  rgba(255, 255, 255, 0.85) 32%,
  rgba(255, 255, 255, 0.64) 48%,
  rgba(255, 255, 255, 0.38) 64%,
  rgba(255, 255, 255, 0.16) 80%,
  rgba(255, 255, 255, 0.04) 92%,
  rgba(255, 255, 255, 0) 100%
)`

const CENTER_VIGNETTE = `radial-gradient(
  ellipse 66% 46% at 50% 50%,
  rgba(15, 23, 42, 0.42) 0%,
  rgba(15, 23, 42, 0.16) 58%,
  rgba(15, 23, 42, 0) 100%
)`

const GLASS_ORB_CLASS =
  'pointer-events-auto flex h-13 w-13 items-center justify-center rounded-full border border-white/35 bg-white/15 shadow-[0_10px_28px_rgba(15,23,42,0.18),inset_0_1px_1px_rgba(255,255,255,0.48)] backdrop-blur-md transition-transform duration-300 hover:scale-105 lg:h-14 lg:w-14'

const GLASS_PILL_CLASS =
  'inline-flex items-center gap-2.5 rounded-xl border border-white/35 bg-white/18 px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_28px_rgba(15,23,42,0.16),inset_0_1px_1px_rgba(255,255,255,0.48)] backdrop-blur-md sm:text-[13px]'

function BannerWordReveal({
  text,
  active,
  delayOffset = 0,
}: {
  text: string
  active: boolean
  delayOffset?: number
}) {
  const shouldReduceMotion = useReducedMotion()
  const words = text.split(' ').filter(Boolean)

  if (shouldReduceMotion) {
    return <>{text}</>
  }

  return (
    <>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.08em]"
        >
          <motion.span
            className="inline-block"
            initial={{ y: '108%', opacity: 0 }}
            animate={
              active ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }
            }
            transition={{
              duration: 0.56,
              delay: delayOffset + idx * 0.055,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </>
  )
}

export function MerapiBanner({ aqi, pm25, onOpenMap }: MerapiBannerProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const isRevealed = useInView(sectionRef, { once: true, amount: 0.25 })
  const uid = useId().replace(/:/g, '')

  const safeAqi = typeof aqi === 'number' ? Math.round(aqi) : 67
  const safePm25 = typeof pm25 === 'number' ? pm25.toFixed(1) : '18.4'
  const aqiMeta = getAqiVisualMeta(safeAqi)
  const leafColor = getLeafColors(safeAqi)

  const floatAnim = (offsetY: number, duration: number, delay = 0) =>
    shouldReduceMotion
      ? undefined
      : {
          y: [0, offsetY, 0],
          transition: {
            duration,
            delay,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        }

  return (
    <section
      ref={sectionRef}
      aria-label="Jelajahi Kualitas Udara Dunia"
      className="relative my-4 flex min-h-[600px] w-full flex-col justify-between overflow-hidden sm:min-h-[660px] lg:min-h-[720px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none"
      >
        <img
          src={merapiBg}
          alt=""
          className="h-full w-full object-cover object-[center_42%]"
          draggable={false}
        />
        <div
          className="absolute inset-0"
          style={{ background: CENTER_VIGNETTE }}
        />
        <div
          className="absolute inset-x-0 top-0 h-44 sm:h-52 lg:h-60"
          style={{ background: TOP_MIST_GRADIENT }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-48 sm:h-56 lg:h-64"
          style={{ background: BOTTOM_MIST_GRADIENT }}
        />
      </div>

      {/* Pill metrik dan ikon cuaca mengambang (desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 mx-auto hidden max-w-[1380px] md:block"
      >
        <motion.div
          animate={floatAnim(-4, 5.2, 0.1)}
          className={`${GLASS_PILL_CLASS} pointer-events-auto absolute top-[25%] left-[7%] lg:left-[8%]`}
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0">
            <defs>
              <linearGradient
                id={`leaf-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={leafColor.top} />
                <stop offset="100%" stopColor={leafColor.bottom} />
              </linearGradient>
            </defs>
            <path
              d="M16.8 3.2C11.2 3.4 6.2 6.2 4.6 11.4c-.35 1.15-.3 2.3.1 3.25l-1.5 1.5a.75.75 0 1 0 1.06 1.06l1.55-1.55c.95.4 2.1.45 3.25.1 5.2-1.6 8-6.6 8.2-12.2a.45.45 0 0 0-.46-.36z"
              fill={`url(#leaf-${uid})`}
            />
            <path
              d="M6.3 13.7c1.9-1.9 4.5-4.1 7.6-6.2"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          <span className="tabular-nums [text-shadow:0_1px_2px_rgba(15,23,42,0.2)]">
            {safeAqi} AQI • {aqiMeta.label}
          </span>
        </motion.div>

        <motion.div
          animate={floatAnim(-4, 5.6, 0.5)}
          className={`${GLASS_PILL_CLASS} pointer-events-auto absolute top-[24.5%] right-[7%] lg:right-[8%]`}
        >
          <svg viewBox="0 0 22 20" className="h-4 w-4 shrink-0">
            <path
              d="M6.4 13.5h9.5a3.3 3.3 0 0 0 .35-6.58 4.4 4.4 0 0 0-8.4-.95A3.1 3.1 0 0 0 6.4 13.5z"
              fill="#FFFFFF"
              fillOpacity="0.92"
            />
            <circle cx="8" cy="16.2" r="0.9" fill="#E2E8F0" />
            <circle cx="11.2" cy="16.8" r="0.9" fill="#E2E8F0" />
            <circle cx="14.4" cy="16.2" r="0.9" fill="#E2E8F0" />
          </svg>
          <span className="tabular-nums [text-shadow:0_1px_2px_rgba(15,23,42,0.2)]">
            PM2.5 • {safePm25} µg/m³
          </span>
        </motion.div>

        <motion.div
          animate={floatAnim(-6, 4.6, 0.2)}
          className={`${GLASS_ORB_CLASS} absolute top-[37.5%] left-[9.5%] lg:left-[10.5%]`}
        >
          <svg viewBox="0 0 32 32" className="h-7 w-7 drop-shadow-xs">
            <defs>
              <linearGradient
                id={`orb-sun-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <linearGradient
                id={`orb-cloud-${uid}`}
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E2E8F0" />
              </linearGradient>
            </defs>
            <g stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round">
              <line x1="20.5" y1="5.2" x2="20.5" y2="7.2" />
              <line x1="26" y1="7.5" x2="24.5" y2="9" />
              <line x1="28" y1="12.8" x2="26" y2="12.8" />
              <line x1="15" y1="7.5" x2="16.5" y2="9" />
            </g>
            <circle cx="20.5" cy="12.8" r="4.8" fill={`url(#orb-sun-${uid})`} />
            <path
              d="M9.5 23.8h12.6a4.4 4.4 0 0 0 .5-8.77 5.7 5.7 0 0 0-10.95-1.25A4.2 4.2 0 0 0 9.5 23.8z"
              fill={`url(#orb-cloud-${uid})`}
            />
          </svg>
        </motion.div>

        <motion.div
          animate={floatAnim(-7, 5.1, 0.8)}
          className={`${GLASS_ORB_CLASS} absolute top-[55%] left-[5%] lg:left-[5.8%]`}
        >
          <svg viewBox="0 0 32 32" className="h-7 w-7 drop-shadow-xs">
            <path
              d="M9 19.6h13.5a4.4 4.4 0 0 0 .5-8.76 5.8 5.8 0 0 0-11.1-1.25A4.3 4.3 0 0 0 9 19.6z"
              fill="#FFFFFF"
            />
            <g stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="round">
              <line x1="11.2" y1="22.4" x2="10.2" y2="25.2" />
              <line x1="15.8" y1="23.2" x2="14.8" y2="26" />
              <line x1="20.4" y1="22.4" x2="19.4" y2="25.2" />
            </g>
          </svg>
        </motion.div>

        <motion.div
          animate={floatAnim(-5, 4.9, 1.3)}
          className={`${GLASS_ORB_CLASS} absolute top-[72.5%] left-[14.5%] lg:left-[15.2%]`}
        >
          <svg viewBox="0 0 32 32" className="h-7 w-7 drop-shadow-xs">
            <path
              d="M9.5 22.4h13.2a4.3 4.3 0 0 0 .5-8.56 5.7 5.7 0 0 0-10.95-1.25A4.2 4.2 0 0 0 9.5 22.4z"
              fill="#FFFFFF"
            />
          </svg>
        </motion.div>

        <motion.div
          animate={floatAnim(-6, 4.7, 0.4)}
          className={`${GLASS_ORB_CLASS} absolute top-[44.5%] right-[5.2%] lg:right-[6%]`}
        >
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="h-7 w-7 drop-shadow-xs"
          >
            <path
              d="M6.5 13h11.8c2 0 3.4-1.35 3.4-3.1s-1.4-3.1-3.25-3.1c-1.55 0-2.75.95-3 2.25"
              stroke="#FFFFFF"
              strokeOpacity="0.92"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M5.5 17.5h17.8c2.1 0 3.6-1.35 3.6-3.2s-1.5-3.2-3.4-3.2"
              stroke="#FFFFFF"
              strokeOpacity="0.92"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M8.5 22h11.4c1.9 0 3.2 1.2 3.2 2.85s-1.3 2.85-3 2.85c-1.45 0-2.5-.85-2.75-2"
              stroke="#FFFFFF"
              strokeOpacity="0.92"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>

        <motion.div
          animate={floatAnim(-5, 5.4, 1.0)}
          className={`${GLASS_ORB_CLASS} absolute top-[70.5%] right-[14.5%] lg:right-[15.2%]`}
        >
          <svg viewBox="0 0 32 32" className="h-7 w-7 drop-shadow-xs">
            <path
              d="M9.5 22.4h13.2a4.3 4.3 0 0 0 .5-8.56 5.7 5.7 0 0 0-10.95-1.25A4.2 4.2 0 0 0 9.5 22.4z"
              fill="#FFFFFF"
            />
          </svg>
        </motion.div>
      </div>

      <div className="relative z-20 mx-auto w-full max-w-[1220px] px-4 pt-24 sm:px-6 sm:pt-28 md:pt-36 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2.5 md:hidden">
          <div className={GLASS_PILL_CLASS}>
            <span
              className={`h-2 w-2 rounded-full ${aqiMeta.dotClass}`}
              aria-hidden="true"
            />
            <span className="tabular-nums">
              {safeAqi} AQI • {aqiMeta.label}
            </span>
          </div>
          <div className={GLASS_PILL_CLASS}>
            <span className="tabular-nums">PM2.5 • {safePm25} µg/m³</span>
          </div>
        </div>
      </div>

      <div className="relative z-20 mx-auto w-full max-w-[1140px] px-4 py-6 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl leading-[1.16] font-bold tracking-[-0.025em] text-white [text-shadow:0_2px_16px_rgba(15,23,42,0.32)] sm:text-4xl lg:text-[48px] xl:text-[52px]">
          <span className="block">
            <BannerWordReveal
              text="Pantau Kualitas Udara"
              active={isRevealed}
              delayOffset={0.04}
            />
          </span>
          <span className="mt-1 block lg:whitespace-nowrap">
            <BannerWordReveal
              text="dari Yogyakarta Hingga Seluruh Dunia"
              active={isRevealed}
              delayOffset={0.18}
            />
          </span>
        </h2>

        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.55, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/95 [text-shadow:0_1px_10px_rgba(15,23,42,0.35)] sm:text-[15px] sm:leading-7"
        >
          Dikembangkan di FMIPA UGM untuk membantu kita bernapas lebih sehat.
          Cek kondisi udara di sekitarmu, pahami risikonya, dan jelajahi
          kualitas udara di berbagai belahan dunia.
        </motion.p>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.5, delay: 0.46, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 flex justify-center"
        >
          <motion.button
            type="button"
            whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.02 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            onClick={onOpenMap}
            className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-[#0F172A] shadow-[0_10px_28px_rgba(15,23,42,0.2)] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Pantau Kualitas Udara
          </motion.button>
        </motion.div>
      </div>

      <div className="relative z-20 mx-auto w-full max-w-[1220px] px-4 pt-20 pb-8 text-center sm:pt-24 sm:pb-10">
        <p className="text-xs font-medium tracking-[0.01em] text-[#334155]">
          Inisiatif Pemantauan Udara FMIPA Universitas Gadjah Mada
        </p>
      </div>
    </section>
  )
}