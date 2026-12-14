import type { AirIndicator } from '../types/airQuality'

/**
 * Palet warna semantik status AQI/PM2.5 untuk badge, dot, dan marker peta.
 */
export type StatusKey = AirIndicator | 'Tidak Tersedia'

export interface StatusPalette {
  fg: string
  line: string
  badgeBg: string
}

export const STATUS_PALETTE: Record<StatusKey, StatusPalette> = {
  Aman: { fg: '#15803D', line: '#16A34A', badgeBg: '#DCFCE7' },
  Sedang: { fg: '#B45309', line: '#EAB308', badgeBg: '#FEF3C7' },
  'Tidak Aman': { fg: '#B91C1C', line: '#DC2626', badgeBg: '#FEE2E2' },
  'Tidak Tersedia': { fg: '#475569', line: '#64748B', badgeBg: '#F1F5F9' },
}

export const ACCENT_COLOR = '#0F766E'

export function getStatusPalette(status: StatusKey): StatusPalette {
  return STATUS_PALETTE[status]
}

export function getMarkerColor(status: StatusKey): string {
  return status === 'Tidak Tersedia' ? ACCENT_COLOR : STATUS_PALETTE[status].line
}
