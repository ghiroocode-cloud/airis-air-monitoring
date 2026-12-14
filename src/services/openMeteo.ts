import type { HourlyDataPoint, LocationAirData, TimeRange } from '../types/airQuality'
import {
  formatCoordinates,
  getAirIndicator,
  parseOpenMeteoTimestamp,
} from '../utils/airIndicator'
import { fetchOpenMeteoAir } from './openMeteoAir'
import { fetchOpenMeteoWeather } from './openMeteoWeather'

export interface OpenMeteoLocationBundle {
  lat: number
  lon: number
  timezone: string
  currentPoint: HourlyDataPoint
  allPoints: HourlyDataPoint[]
  anchorIndex: number
}

function sanitizeNumber(value: number | null | undefined): number | null {
  return typeof value === 'number' && !Number.isNaN(value) ? value : null
}

function getJakartaNowIsoHour(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(new Date())

  const lookup = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  const rawHour = lookup('hour')
  const normalizedHour = rawHour === '24' ? '00' : rawHour
  return `${lookup('year')}-${lookup('month')}-${lookup('day')}T${normalizedHour}:00`
}

/**
 * Fallback data kosong saat endpoint belum merespons atau gagal.
 */
export function buildUnavailableLocationData(
  lat: number,
  lon: number,
  locationName: string | null,
): LocationAirData {
  const formatted = parseOpenMeteoTimestamp(getJakartaNowIsoHour())
  const emptyPoint: HourlyDataPoint = {
    ...formatted,
    aqi: null,
    pm25: null,
    pm10: null,
    co: null,
    no2: null,
    temperature: null,
    humidity: null,
    weatherCode: null,
    indicator: 'Tidak Tersedia',
  }

  return {
    lat,
    lon,
    locationName: locationName ?? formatCoordinates(lat, lon),
    timezone: 'Asia/Jakarta (WIB)',
    current: emptyPoint,
    series: [emptyPoint],
  }
}

/**
 * Ambil data kualitas udara dan cuaca per jam lalu gabungkan pada zona waktu Asia/Jakarta.
 */
export async function fetchOpenMeteoLocationBundle(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<OpenMeteoLocationBundle> {
  const [airRes, weatherRes] = await Promise.all([
    fetchOpenMeteoAir(lat, lon, signal),
    fetchOpenMeteoWeather(lat, lon, signal),
  ])

  const weatherTimes = weatherRes.hourly?.time ?? []
  const airTimes = airRes.hourly?.time ?? []
  const weatherIdxMap = new Map(weatherTimes.map((t, i) => [t, i]))
  const airIdxMap = new Map(airTimes.map((t, i) => [t, i]))
  const sortedTimes = Array.from(new Set([...weatherTimes, ...airTimes])).sort()

  const allPoints: HourlyDataPoint[] = sortedTimes.map((timeStr) => {
    const aIdx = airIdxMap.get(timeStr)
    const wIdx = weatherIdxMap.get(timeStr)
    const pm25 = sanitizeNumber(aIdx !== undefined ? airRes.hourly?.pm2_5?.[aIdx] : null)
    const formatted = parseOpenMeteoTimestamp(timeStr)

    return {
      ...formatted,
      aqi: sanitizeNumber(aIdx !== undefined ? airRes.hourly?.us_aqi?.[aIdx] : null),
      pm25,
      pm10: sanitizeNumber(aIdx !== undefined ? airRes.hourly?.pm10?.[aIdx] : null),
      co: sanitizeNumber(aIdx !== undefined ? airRes.hourly?.carbon_monoxide?.[aIdx] : null),
      no2: sanitizeNumber(aIdx !== undefined ? airRes.hourly?.nitrogen_dioxide?.[aIdx] : null),
      temperature: sanitizeNumber(
        wIdx !== undefined ? weatherRes.hourly?.temperature_2m?.[wIdx] : null,
      ),
      humidity: sanitizeNumber(
        wIdx !== undefined ? weatherRes.hourly?.relative_humidity_2m?.[wIdx] : null,
      ),
      weatherCode: sanitizeNumber(
        wIdx !== undefined ? weatherRes.hourly?.weather_code?.[wIdx] : null,
      ),
      indicator: getAirIndicator(pm25),
    }
  })

  if (allPoints.length === 0) {
    const fallback = buildUnavailableLocationData(lat, lon, null)
    return {
      lat,
      lon,
      timezone: 'Asia/Jakarta (WIB)',
      currentPoint: fallback.current,
      allPoints: fallback.series,
      anchorIndex: 0,
    }
  }

  const rawNowTime =
    airRes.current?.time ?? weatherRes.current?.time ?? getJakartaNowIsoHour()
  const currentHourIso = `${rawNowTime.slice(0, 13)}:00`

  let anchorIndex = 0
  for (let i = 0; i < allPoints.length; i++) {
    if (allPoints[i].timestamp <= currentHourIso) anchorIndex = i
    else break
  }

  const anchorHourly = allPoints[anchorIndex]
  const currentFormatted = parseOpenMeteoTimestamp(rawNowTime)
  const currentPm25 = sanitizeNumber(airRes.current?.pm2_5) ?? anchorHourly.pm25

  const currentPoint: HourlyDataPoint = {
    ...currentFormatted,
    aqi: sanitizeNumber(airRes.current?.us_aqi) ?? anchorHourly.aqi,
    pm25: currentPm25,
    pm10: sanitizeNumber(airRes.current?.pm10) ?? anchorHourly.pm10,
    co: sanitizeNumber(airRes.current?.carbon_monoxide) ?? anchorHourly.co,
    no2: sanitizeNumber(airRes.current?.nitrogen_dioxide) ?? anchorHourly.no2,
    temperature:
      sanitizeNumber(weatherRes.current?.temperature_2m) ?? anchorHourly.temperature,
    humidity:
      sanitizeNumber(weatherRes.current?.relative_humidity_2m) ?? anchorHourly.humidity,
    weatherCode:
      sanitizeNumber(weatherRes.current?.weather_code) ?? anchorHourly.weatherCode ?? null,
    indicator: getAirIndicator(currentPm25),
  }

  return {
    lat,
    lon,
    timezone: airRes.timezone ?? weatherRes.timezone ?? 'Asia/Jakarta',
    currentPoint,
    allPoints,
    anchorIndex,
  }
}

/**
 * Potong deret waktu sesuai rentang:
 * - 24h: 24 jam ke depan mulai dari current.time
 * - 7d: 168 titik ke belakang hingga current.time
 * - 30d: 720 titik ke belakang hingga current.time
 */
export function sliceBundleForRange(
  bundle: OpenMeteoLocationBundle,
  locationName: string | null,
  range: TimeRange,
): LocationAirData {
  const { allPoints, anchorIndex, currentPoint, lat, lon, timezone } = bundle
  let series: HourlyDataPoint[]

  if (range === '24h') {
    const forwardSlice = allPoints.slice(anchorIndex, anchorIndex + 24)
    series =
      forwardSlice.length >= 24
        ? forwardSlice
        : allPoints.slice(Math.max(0, allPoints.length - 24))
  } else {
    const hoursBack = range === '7d' ? 168 : 720
    const endExclusive = anchorIndex + 1
    series = allPoints.slice(Math.max(0, endExclusive - hoursBack), endExclusive)
  }

  return {
    lat,
    lon,
    locationName: locationName ?? formatCoordinates(lat, lon),
    timezone,
    current: currentPoint,
    series: series.length > 0 ? series : [currentPoint],
  }
}
