import type {
  AirIndicator,
  ChartMetric,
  HourlyDataPoint,
  TimeRange,
} from '../types/airQuality'

export const DEFAULT_LOCATION = {
  lat: -7.7666,
  lon: 110.3765,
  name: 'FMIPA UGM, DI Yogyakarta',
} as const

export interface IndicatorBadgeStyle {
  text: string
  bg: string
  border: string
  dot: string
  solidBg: string
  cardGradient: string
  atmosphereGradient: string
}

const INDICATOR_STYLES: Record<AirIndicator | 'Tidak Tersedia', IndicatorBadgeStyle> = {
  Aman: {
    text: 'text-[#15803D]',
    bg: 'bg-[#DCFCE7]',
    border: 'border-[#BBF7D0]',
    dot: 'bg-[#15803D]',
    solidBg: 'bg-[#15803D]',
    cardGradient:
      'bg-gradient-to-r from-[#15803D]/90 via-[#16A34A]/90 to-[#22C55E]/90 shadow-[0_12px_28px_-8px_rgba(22,163,74,0.38)]',
    atmosphereGradient:
      'bg-gradient-to-b from-emerald-500/12 via-emerald-500/4 to-transparent',
  },
  Sedang: {
    text: 'text-[#B45309]',
    bg: 'bg-[#FEF3C7]',
    border: 'border-[#FDE68A]',
    dot: 'bg-[#D97706]',
    solidBg: 'bg-[#D99B16]',
    cardGradient:
      'bg-gradient-to-r from-[#D99B16]/90 via-[#E5A91A]/90 to-[#FACC15]/90 shadow-[0_12px_28px_-8px_rgba(234,179,8,0.38)]',
    atmosphereGradient:
      'bg-gradient-to-b from-amber-500/12 via-amber-500/4 to-transparent',
  },
  'Tidak Aman': {
    text: 'text-[#B91C1C]',
    bg: 'bg-[#FEE2E2]',
    border: 'border-[#FECACA]',
    dot: 'bg-[#B91C1C]',
    solidBg: 'bg-[#B91C1C]',
    cardGradient:
      'bg-gradient-to-r from-[#991B1B]/90 via-[#DC2626]/90 to-[#EF4444]/90 shadow-[0_12px_28px_-8px_rgba(220,38,38,0.38)]',
    atmosphereGradient:
      'bg-gradient-to-b from-rose-500/12 via-rose-500/4 to-transparent',
  },
  'Tidak Tersedia': {
    text: 'text-[#64748B]',
    bg: 'bg-[#F1F5F9]',
    border: 'border-[#E2E8F0]',
    dot: 'bg-[#94A3B8]',
    solidBg: 'bg-[#475569]',
    cardGradient:
      'bg-gradient-to-r from-[#475569]/90 via-[#64748B]/90 to-[#64748B]/90 shadow-[0_10px_24px_-8px_rgba(71,85,105,0.28)]',
    atmosphereGradient:
      'bg-gradient-to-b from-slate-400/12 via-slate-400/4 to-transparent',
  },
}

export function getAirIndicator(
  pm25: number | null | undefined,
): AirIndicator | 'Tidak Tersedia' {
  if (pm25 === null || pm25 === undefined || Number.isNaN(pm25)) return 'Tidak Tersedia'
  if (pm25 <= 15.5) return 'Aman'
  if (pm25 <= 55.4) return 'Sedang'
  return 'Tidak Aman'
}

export function getIndicatorStyle(indicator: AirIndicator | 'Tidak Tersedia'): IndicatorBadgeStyle {
  return INDICATOR_STYLES[indicator]
}

export function formatMetricValue(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return value.toFixed(decimals)
}

export function formatCoordinates(lat: number, lon: number): string {
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`
}

export function isCoordinateLocationName(name: string): boolean {
  return /^-?\d+(?:\.\d+)?,\s*-?\d+(?:\.\d+)?$/.test(name.trim())
}

const dayFormatter = new Intl.DateTimeFormat('id-ID', { weekday: 'long' })
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function padTwo(num: number): string {
  return String(num).padStart(2, '0')
}

/**
 * Memformat string ISO lokal Open-Meteo ("YYYY-MM-DDTHH:mm") tanpa pergeseran timezone OS.
 */
export function parseOpenMeteoTimestamp(isoLocal: string) {
  const [datePart = '1970-01-01', timePart = '00:00'] = isoLocal.split('T')
  const [year = 1970, month = 1, day = 1] = datePart.split('-').map(Number)
  const [hours = 0, minutes = 0] = timePart.split(':').map(Number)
  const dateObj = new Date(year, month - 1, day, hours, minutes)
  const rawDay = dayFormatter.format(dateObj)

  return {
    timestamp: `${year}-${padTwo(month)}-${padTwo(day)}T${padTwo(hours)}:${padTwo(minutes)}`,
    dayName: rawDay.charAt(0).toUpperCase() + rawDay.slice(1),
    dateLabel: dateFormatter.format(dateObj),
    timeLabel: `${padTwo(hours)}:${padTwo(minutes)}`,
  }
}

export interface ChartMetricMeta {
  key: ChartMetric
  label: string
  unit: string
  color: string
  decimals: number
}

export const CHART_METRIC_META: Record<ChartMetric, ChartMetricMeta> = {
  pm25: { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', color: '#0F766E', decimals: 1 },
  temperature: { key: 'temperature', label: 'Suhu', unit: '°C', color: '#D97706', decimals: 1 },
  humidity: { key: 'humidity', label: 'Kelembapan', unit: '%', color: '#0284C7', decimals: 0 },
}

export function formatChartPointValue(point: HourlyDataPoint, metric: ChartMetric): string {
  const meta = CHART_METRIC_META[metric]
  const rawValue = point[metric]
  if (rawValue === null || rawValue === undefined || Number.isNaN(rawValue)) return '—'
  return `${rawValue.toFixed(meta.decimals)} ${meta.unit}`
}

function averageNullable(values: Array<number | null>, decimals = 1): number | null {
  const valid = values.filter((v): v is number => v !== null && !Number.isNaN(v))
  if (valid.length === 0) return null
  const sum = valid.reduce((acc, v) => acc + v, 0)
  const factor = 10 ** decimals
  return Math.round((sum / valid.length) * factor) / factor
}

export function aggregateEverySixHours(series: HourlyDataPoint[]): HourlyDataPoint[] {
  const result: HourlyDataPoint[] = []
  for (let i = 0; i < series.length; i += 6) {
    const chunk = series.slice(i, i + 6)
    const representative = chunk[chunk.length - 1]
    const pm25 = averageNullable(chunk.map((item) => item.pm25), 1)
    result.push({
      ...representative,
      aqi: averageNullable(chunk.map((item) => item.aqi), 0),
      pm25,
      pm10: averageNullable(chunk.map((item) => item.pm10), 1),
      co: averageNullable(chunk.map((item) => item.co), 0),
      no2: averageNullable(chunk.map((item) => item.no2), 1),
      temperature: averageNullable(chunk.map((item) => item.temperature), 1),
      humidity: averageNullable(chunk.map((item) => item.humidity), 0),
      indicator: getAirIndicator(pm25),
    })
  }
  return result
}

export interface ForecastSlot {
  slotIndex: number
  slotLabel: string
  subLabel?: string
  temperature: number | null
  humidity: number | null
  pm25: number | null
  weatherCode: number | null
  indicator: AirIndicator | 'Tidak Tersedia'
  tooltipLabel: string
}

export function buildHourlyForecastSlots(
  series: HourlyDataPoint[],
  range: TimeRange,
): ForecastSlot[] {
  if (series.length === 0) return []

  if (range === '24h') {
    return series.slice(0, 24).map((point, idx) => ({
      slotIndex: idx,
      slotLabel: point.timeLabel.replace(':', '.'),
      temperature: point.temperature,
      humidity: point.humidity,
      pm25: point.pm25,
      weatherCode: point.weatherCode ?? null,
      indicator: point.indicator,
      tooltipLabel: `${point.dayName}, ${point.dateLabel} · ${point.timeLabel} WIB`,
    }))
  }

  const dayBuckets = new Map<string, HourlyDataPoint[]>()
  for (const point of series) {
    const dateKey = point.timestamp.slice(0, 10)
    const existing = dayBuckets.get(dateKey)
    if (existing) existing.push(point)
    else dayBuckets.set(dateKey, [point])
  }

  const targetDays = range === '7d' ? 7 : 30
  const dailyGroups = Array.from(dayBuckets.values()).slice(-targetDays)

  return dailyGroups.map((group, idx) => {
    const midday = group.find((p) => p.timeLabel === '12:00') ?? group[Math.floor(group.length / 2)]
    const rep = group[group.length - 1]
    const pm25 = averageNullable(group.map((item) => item.pm25), 1)

    return {
      slotIndex: idx,
      slotLabel: rep.dateLabel.replace(/\s\d{4}$/, ''),
      subLabel: range === '7d' ? rep.dayName : rep.dayName.slice(0, 3),
      temperature: averageNullable(group.map((item) => item.temperature), 0),
      humidity: averageNullable(group.map((item) => item.humidity), 0),
      pm25,
      weatherCode: midday?.weatherCode ?? rep.weatherCode ?? null,
      indicator: getAirIndicator(pm25),
      tooltipLabel: `${rep.dayName}, ${rep.dateLabel}`,
    }
  })
}
