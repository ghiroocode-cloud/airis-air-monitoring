import type { Transition, Variants } from 'framer-motion'
import { useSyncExternalStore } from 'react'

/** Token durasi dan easing animasi antarmuka. */
export const duration = {
  micro: 0.18,
  base: 0.22,
  emphasis: 0.26,
  /** Durasi opacity saat prefers-reduced-motion aktif (≤120ms). */
  reduced: 0.12,
  /** Durasi pulse halo marker saat koordinat berpindah. */
  markerPulse: 0.48,
} as const

export const ease = {
  out: [0.22, 1, 0.36, 1] as [number, number, number, number],
} as const

export const spring = {
  snappy: { type: 'spring', stiffness: 420, damping: 38, mass: 0.8 },
  panel: { type: 'spring', stiffness: 300, damping: 36 },
} as const satisfies Record<string, Transition>

/** Transisi default untuk MotionConfig (kartu masuk) & versi reduced-motion. */
export const defaultTransition: Transition = {
  duration: duration.emphasis,
  ease: ease.out,
}
export const reducedTransition: Transition = { duration: duration.reduced }

export const STAGGER_STEP = 0.04

/** Container stagger — hanya transisi, tanpa animasi properti sendiri. */
export function createStagger(delayChildren = 0): Variants {
  return {
    hidden: {},
    show: { transition: { staggerChildren: STAGGER_STEP, delayChildren } },
  }
}

export const fadeUpItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
}

export const TAP_PRESS = {
  scale: 0.98,
  transition: { duration: duration.micro, ease: ease.out },
}

export const HOVER_COLOR_TRANSITION =
  'transition-colors duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
export const CARD_HOVER = `${HOVER_COLOR_TRANSITION} hover:border-[#CBD5E1]`

/** Tinggi handle drawer mobile yang tetap terlihat saat terciut (px). */
export const MOBILE_DRAWER_PEEK = 82

const DESKTOP_QUERY = '(min-width: 1024px)'

function subscribeDesktop(onChange: () => void): () => void {
  const mql = window.matchMedia(DESKTOP_QUERY)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}

function getDesktopSnapshot(): boolean {
  return window.matchMedia(DESKTOP_QUERY).matches
}

export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => true)
}
