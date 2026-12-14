export type TimeRange = '24h' | '7d' | '30d'
export type AirIndicator = 'Aman' | 'Sedang' | 'Tidak Aman'
export type ChartMetric = 'pm25' | 'temperature' | 'humidity'

export interface HourlyDataPoint {
  timestamp: string // "2026-12-02T10:00"
  dayName: string // "Rabu" (locale id-ID)
  dateLabel: string // "2 Des 2026" (locale id-ID)
  timeLabel: string // "10:00"
  aqi: number | null // us_aqi
  pm25: number | null // µg/m³
  pm10: number | null // µg/m³
  co: number | null // µg/m³
  no2: number | null // µg/m³
  temperature: number | null // °C
  humidity: number | null // %
  weatherCode?: number | null // WMO weather_code
  indicator: AirIndicator | 'Tidak Tersedia'
}

export interface LocationAirData {
  lat: number
  lon: number
  locationName: string // Nama dari search bar / preset, atau koordinat terformat
  timezone: string
  current: HourlyDataPoint
  series: HourlyDataPoint[]
}

export interface GeoSearchResult {
  id: number
  name: string
  admin1?: string // Provinsi
  country?: string
  latitude: number
  longitude: number
}
