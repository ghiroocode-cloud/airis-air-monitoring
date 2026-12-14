import { useId } from 'react'
import { mapWmoWeatherCategory } from '../services/openMeteoWeather'
import type { ForecastSlot } from '../utils/airIndicator'

interface ForecastConditionIconProps {
  slot: ForecastSlot
  isHourly: boolean
}

type WeatherVisual =
  | 'sun'
  | 'sun-hot'
  | 'sun-frost'
  | 'moon'
  | 'moon-frost'
  | 'partly-cloudy-day'
  | 'partly-cloudy-frost'
  | 'partly-cloudy-night'
  | 'overcast'
  | 'overcast-cold'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'sleet'
  | 'thunderstorm'
  | 'snow'

function resolveConditionVisual(
  slot: ForecastSlot,
  isNight: boolean,
): { visual: WeatherVisual; label: string } {
  const category = mapWmoWeatherCategory(slot.weatherCode)
  const temp = slot.temperature
  const isFreezing = temp !== null && temp <= 0
  const isCold = temp !== null && temp <= 4
  const isHot = temp !== null && temp >= 34

  switch (category) {
    case 'thunderstorm':
      return { visual: 'thunderstorm', label: 'Hujan petir' }
    case 'rain':
      return isFreezing
        ? { visual: 'sleet', label: 'Hujan es' }
        : { visual: 'rain', label: 'Hujan' }
    case 'drizzle':
      return isFreezing
        ? { visual: 'sleet', label: 'Gerimis membeku' }
        : { visual: 'drizzle', label: 'Gerimis' }
    case 'snow':
      return { visual: 'snow', label: 'Salju' }
    case 'fog':
      return {
        visual: 'fog',
        label: isFreezing ? 'Kabut beku' : 'Berkabut',
      }
    case 'overcast':
      return isFreezing
        ? { visual: 'overcast-cold', label: 'Mendung dingin' }
        : { visual: 'overcast', label: 'Berawan' }
    case 'partly-cloudy':
      if (isNight) {
        return {
          visual: 'partly-cloudy-night',
          label: isCold ? 'Malam berawan dingin' : 'Malam berawan',
        }
      }
      if (isFreezing) {
        return { visual: 'partly-cloudy-frost', label: 'Berawan membeku' }
      }
      return {
        visual: 'partly-cloudy-day',
        label: isCold ? 'Cerah berawan dingin' : 'Cerah berawan',
      }
    case 'clear':
      if (isNight) {
        return isCold
          ? {
              visual: 'moon-frost',
              label: isFreezing ? 'Malam cerah membeku' : 'Malam cerah dingin',
            }
          : { visual: 'moon', label: 'Malam cerah' }
      }
      if (isCold) {
        return {
          visual: 'sun-frost',
          label: isFreezing ? 'Cerah membeku' : 'Cerah dingin',
        }
      }
      if (isHot) {
        return { visual: 'sun-hot', label: 'Cerah terik' }
      }
      return { visual: 'sun', label: 'Cerah' }
    default:
      break
  }

  // Fallback jika weather_code bernilai null
  if (slot.pm25 !== null && slot.pm25 > 45) {
    return { visual: 'fog', label: 'Berkabut partikulat' }
  }
  if (isFreezing && slot.humidity !== null && slot.humidity >= 80) {
    return { visual: 'snow', label: 'Dingin bersalju' }
  }
  if (slot.humidity !== null && slot.humidity >= 84) {
    return isFreezing
      ? { visual: 'overcast-cold', label: 'Mendung dingin' }
      : { visual: 'overcast', label: 'Berawan lembap' }
  }
  if (isNight) {
    if (slot.humidity !== null && slot.humidity >= 72) {
      return { visual: 'partly-cloudy-night', label: 'Malam berawan' }
    }
    return isCold
      ? { visual: 'moon-frost', label: 'Malam cerah dingin' }
      : { visual: 'moon', label: 'Malam cerah' }
  }
  if (slot.humidity !== null && slot.humidity >= 72) {
    return isFreezing
      ? { visual: 'partly-cloudy-frost', label: 'Berawan dingin' }
      : { visual: 'partly-cloudy-day', label: 'Cerah berawan' }
  }
  if (isCold) {
    return {
      visual: 'sun-frost',
      label: isFreezing ? 'Cerah membeku' : 'Cerah dingin',
    }
  }
  if (isHot) {
    return { visual: 'sun-hot', label: 'Cerah terik' }
  }
  return { visual: 'sun', label: 'Cerah' }
}

function FrostBadge({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle r="4.8" fill="#EFF6FF" stroke="#38BDF8" strokeWidth="1" />
      <g stroke="#0284C7" strokeWidth="1.15" strokeLinecap="round">
        <line x1="0" y1="-2.7" x2="0" y2="2.7" />
        <line x1="-2.3" y1="-1.35" x2="2.3" y2="1.35" />
        <line x1="-2.3" y1="1.35" x2="2.3" y2="-1.35" />
      </g>
    </g>
  )
}

export function ForecastConditionIcon({
  slot,
  isHourly,
}: ForecastConditionIconProps) {
  const uid = useId().replace(/:/g, '')
  const parsedHour = isHourly
    ? Number.parseInt(slot.slotLabel.slice(0, 2), 10)
    : 12
  const isNight =
    isHourly && !Number.isNaN(parsedHour) && (parsedHour < 6 || parsedHour >= 18)

  const { visual, label } = resolveConditionVisual(slot, isNight)

  const sunGrad = `w-sun-${uid}`
  const hotSunGrad = `w-hsun-${uid}`
  const paleSunGrad = `w-psun-${uid}`
  const moonGrad = `w-moon-${uid}`
  const cloudGrad = `w-cloud-${uid}`
  const coldCloudGrad = `w-ccloud-${uid}`
  const darkCloudGrad = `w-dcloud-${uid}`

  return (
    <span
      title={label}
      className="mx-auto my-2 inline-flex items-center justify-center"
    >
      <svg
        viewBox="0 0 28 28"
        role="img"
        aria-label={label}
        className="h-6 w-6 shrink-0 drop-shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
      >
        <defs>
          <linearGradient id={sunGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id={hotSunGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDBA74" />
            <stop offset="55%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={paleSunGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id={moonGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
          <linearGradient id={cloudGrad} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id={coldCloudGrad} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#93C5FD" />
          </linearGradient>
          <linearGradient id={darkCloudGrad} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
        </defs>

        {visual === 'sun' && (
          <g>
            <g stroke="#F59E0B" strokeWidth="1.9" strokeLinecap="round">
              <line x1="14" y1="2.5" x2="14" y2="5" />
              <line x1="14" y1="23" x2="14" y2="25.5" />
              <line x1="2.5" y1="14" x2="5" y2="14" />
              <line x1="23" y1="14" x2="25.5" y2="14" />
              <line x1="5.9" y1="5.9" x2="7.7" y2="7.7" />
              <line x1="20.3" y1="20.3" x2="22.1" y2="22.1" />
              <line x1="22.1" y1="5.9" x2="20.3" y2="7.7" />
              <line x1="7.7" y1="20.3" x2="5.9" y2="22.1" />
            </g>
            <circle cx="14" cy="14" r="6" fill={`url(#${sunGrad})`} />
          </g>
        )}

        {visual === 'sun-hot' && (
          <g>
            <circle cx="14" cy="14" r="9.5" fill="#FDBA74" opacity="0.28" />
            <g stroke="#EA580C" strokeWidth="2" strokeLinecap="round">
              <line x1="14" y1="2.2" x2="14" y2="4.8" />
              <line x1="14" y1="23.2" x2="14" y2="25.8" />
              <line x1="2.2" y1="14" x2="4.8" y2="14" />
              <line x1="23.2" y1="14" x2="25.8" y2="14" />
              <line x1="5.7" y1="5.7" x2="7.5" y2="7.5" />
              <line x1="20.5" y1="20.5" x2="22.3" y2="22.3" />
              <line x1="22.3" y1="5.7" x2="20.5" y2="7.5" />
              <line x1="7.5" y1="20.5" x2="5.7" y2="22.3" />
            </g>
            <circle cx="14" cy="14" r="6.2" fill={`url(#${hotSunGrad})`} />
          </g>
        )}

        {visual === 'sun-frost' && (
          <g>
            <g stroke="#93C5FD" strokeWidth="1.7" strokeLinecap="round">
              <line x1="12" y1="2.8" x2="12" y2="5" />
              <line x1="12" y1="19" x2="12" y2="21.2" />
              <line x1="2.8" y1="12" x2="5" y2="12" />
              <line x1="19" y1="12" x2="21.2" y2="12" />
              <line x1="5.5" y1="5.5" x2="7.1" y2="7.1" />
              <line x1="18.5" y1="5.5" x2="16.9" y2="7.1" />
              <line x1="7.1" y1="16.9" x2="5.5" y2="18.5" />
            </g>
            <circle
              cx="12"
              cy="12"
              r="5.2"
              fill={`url(#${paleSunGrad})`}
              stroke="#F59E0B"
              strokeOpacity="0.45"
              strokeWidth="0.7"
            />
            <FrostBadge cx={19.5} cy={19.5} />
          </g>
        )}

        {visual === 'moon' && (
          <g>
            <path
              d="M19.8 17.6A7.6 7.6 0 0 1 10.4 8.2a7.6 7.6 0 1 0 9.4 9.4z"
              fill={`url(#${moonGrad})`}
            />
            <circle cx="20.5" cy="7.5" r="1.2" fill="#FBBF24" />
            <circle cx="23" cy="11" r="0.8" fill="#A5B4FC" />
          </g>
        )}

        {visual === 'moon-frost' && (
          <g>
            <path
              d="M17.4 16.2A6.8 6.8 0 0 1 9 7.8a6.8 6.8 0 1 0 8.4 8.4z"
              fill={`url(#${moonGrad})`}
            />
            <FrostBadge cx={19.5} cy={19.5} />
          </g>
        )}

        {visual === 'partly-cloudy-day' && (
          <g>
            <g stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round">
              <line x1="18.5" y1="3.2" x2="18.5" y2="5" />
              <line x1="23.2" y1="5.3" x2="21.9" y2="6.6" />
              <line x1="25" y1="10" x2="23.2" y2="10" />
              <line x1="13.8" y1="5.3" x2="15.1" y2="6.6" />
            </g>
            <circle cx="18.5" cy="10" r="4.5" fill={`url(#${sunGrad})`} />
            <path
              d="M8.5 21.5h11.2a4.3 4.3 0 0 0 .5-8.56 5.6 5.6 0 0 0-10.75-1.2A4.1 4.1 0 0 0 8.5 21.5z"
              fill={`url(#${cloudGrad})`}
              stroke="#94A3B8"
              strokeWidth="0.9"
            />
          </g>
        )}

        {visual === 'partly-cloudy-frost' && (
          <g>
            <circle cx="18.2" cy="9.4" r="4" fill={`url(#${paleSunGrad})`} />
            <path
              d="M7.6 20.6h10.8a4 4 0 0 0 .45-7.95 5.2 5.2 0 0 0-10.05-1.1A3.9 3.9 0 0 0 7.6 20.6z"
              fill={`url(#${coldCloudGrad})`}
              stroke="#60A5FA"
              strokeWidth="0.9"
            />
            <FrostBadge cx={20.2} cy={20.2} />
          </g>
        )}

        {visual === 'partly-cloudy-night' && (
          <g>
            <path
              d="M22.8 11.4a5 5 0 0 1-6.2-6.2 5 5 0 1 0 6.2 6.2z"
              fill={`url(#${moonGrad})`}
            />
            <path
              d="M8.2 21.8h11.3a4.3 4.3 0 0 0 .5-8.56 5.6 5.6 0 0 0-10.75-1.2A4.1 4.1 0 0 0 8.2 21.8z"
              fill={`url(#${cloudGrad})`}
              stroke="#94A3B8"
              strokeWidth="0.9"
            />
          </g>
        )}

        {visual === 'overcast' && (
          <g>
            <path
              d="M11 16.5h9.8a3.6 3.6 0 0 0 .4-7.18 4.8 4.8 0 0 0-9.1-1.05A3.5 3.5 0 0 0 11 16.5z"
              fill={`url(#${darkCloudGrad})`}
            />
            <path
              d="M7.5 21.5h12.2a4.3 4.3 0 0 0 .5-8.56 5.6 5.6 0 0 0-10.75-1.2A4.1 4.1 0 0 0 7.5 21.5z"
              fill={`url(#${cloudGrad})`}
              stroke="#94A3B8"
              strokeWidth="0.9"
            />
          </g>
        )}

        {visual === 'overcast-cold' && (
          <g>
            <path
              d="M10.5 16.2h9.5a3.5 3.5 0 0 0 .4-6.98 4.6 4.6 0 0 0-8.8-1A3.4 3.4 0 0 0 10.5 16.2z"
              fill={`url(#${darkCloudGrad})`}
            />
            <path
              d="M7.2 21h11.6a4.1 4.1 0 0 0 .5-8.16 5.4 5.4 0 0 0-10.35-1.15A3.9 3.9 0 0 0 7.2 21z"
              fill={`url(#${coldCloudGrad})`}
              stroke="#60A5FA"
              strokeWidth="0.9"
            />
            <FrostBadge cx={20.2} cy={20.2} />
          </g>
        )}

        {visual === 'fog' && (
          <g>
            <path
              d="M7.8 17.5h12a4 4 0 0 0 .45-7.96 5.3 5.3 0 0 0-10.1-1.15A3.8 3.8 0 0 0 7.8 17.5z"
              fill={`url(#${cloudGrad})`}
              stroke="#94A3B8"
              strokeWidth="0.9"
            />
            <g stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round">
              <line x1="6" y1="20.8" x2="22" y2="20.8" />
              <line x1="8.5" y1="24" x2="19.5" y2="24" stroke="#CBD5E1" />
            </g>
          </g>
        )}

        {visual === 'drizzle' && (
          <g>
            <path
              d="M7.5 17.8h12.2a4.1 4.1 0 0 0 .5-8.16 5.4 5.4 0 0 0-10.35-1.15A3.9 3.9 0 0 0 7.5 17.8z"
              fill={`url(#${cloudGrad})`}
              stroke="#94A3B8"
              strokeWidth="0.9"
            />
            <g stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round">
              <line x1="10.2" y1="20.6" x2="9.4" y2="22.8" />
              <line x1="14.5" y1="21.4" x2="13.7" y2="23.6" />
              <line x1="18.6" y1="20.6" x2="17.8" y2="22.8" />
            </g>
          </g>
        )}

        {visual === 'rain' && (
          <g>
            <path
              d="M7.5 17.2h12.2a4.1 4.1 0 0 0 .5-8.16 5.4 5.4 0 0 0-10.35-1.15A3.9 3.9 0 0 0 7.5 17.2z"
              fill={`url(#${darkCloudGrad})`}
              stroke="#64748B"
              strokeWidth="0.85"
            />
            <g stroke="#0284C7" strokeWidth="1.9" strokeLinecap="round">
              <line x1="10" y1="19.8" x2="8.6" y2="23.8" />
              <line x1="14.4" y1="20.4" x2="13" y2="24.4" />
              <line x1="18.8" y1="19.8" x2="17.4" y2="23.8" />
            </g>
          </g>
        )}

        {visual === 'sleet' && (
          <g>
            <path
              d="M7.5 17h12.2a4.1 4.1 0 0 0 .5-8.16 5.4 5.4 0 0 0-10.35-1.15A3.9 3.9 0 0 0 7.5 17z"
              fill={`url(#${coldCloudGrad})`}
              stroke="#60A5FA"
              strokeWidth="0.85"
            />
            <g stroke="#0284C7" strokeWidth="1.8" strokeLinecap="round">
              <line x1="10" y1="19.8" x2="8.9" y2="23" />
              <line x1="18.6" y1="19.8" x2="17.5" y2="23" />
            </g>
            <g
              transform="translate(14.2, 22.4)"
              stroke="#4F46E5"
              strokeWidth="1.2"
              strokeLinecap="round"
            >
              <line x1="0" y1="-2.2" x2="0" y2="2.2" />
              <line x1="-1.9" y1="-1.1" x2="1.9" y2="1.1" />
              <line x1="-1.9" y1="1.1" x2="1.9" y2="-1.1" />
            </g>
          </g>
        )}

        {visual === 'thunderstorm' && (
          <g>
            <path
              d="M7.5 16.8h12.2a4.1 4.1 0 0 0 .5-8.16 5.4 5.4 0 0 0-10.35-1.15A3.9 3.9 0 0 0 7.5 16.8z"
              fill={`url(#${darkCloudGrad})`}
              stroke="#64748B"
              strokeWidth="0.85"
            />
            <path
              d="M15.2 15.5l-3 5h2.5l-1.2 4.5 4.2-6h-2.5l1.2-3.5z"
              fill="#F59E0B"
              stroke="#FFFFFF"
              strokeWidth="0.5"
              strokeLinejoin="round"
            />
            <line
              x1="9.2"
              y1="19.5"
              x2="8.2"
              y2="22.4"
              stroke="#0284C7"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </g>
        )}

        {visual === 'snow' && (
          <g>
            <path
              d="M7.5 17h12.2a4.1 4.1 0 0 0 .5-8.16 5.4 5.4 0 0 0-10.35-1.15A3.9 3.9 0 0 0 7.5 17z"
              fill={`url(#${coldCloudGrad})`}
              stroke="#60A5FA"
              strokeWidth="0.9"
            />
            {[
              { x: 9.8, y: 21.4 },
              { x: 14.2, y: 23.4 },
              { x: 18.6, y: 21.4 },
            ].map((flake) => (
              <g
                key={`${flake.x}-${flake.y}`}
                transform={`translate(${flake.x}, ${flake.y})`}
                stroke="#0284C7"
                strokeWidth="1.15"
                strokeLinecap="round"
              >
                <line x1="0" y1="-2" x2="0" y2="2" />
                <line x1="-1.7" y1="-1" x2="1.7" y2="1" />
                <line x1="-1.7" y1="1" x2="1.7" y2="-1" />
              </g>
            ))}
          </g>
        )}
      </svg>
    </span>
  )
}