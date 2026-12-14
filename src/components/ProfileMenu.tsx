import { type CredentialResponse, GoogleLogin } from '@react-oauth/google'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Bookmark,
  BookmarkCheck,
  LogOut,
  MapPin,
  Settings2,
  ShieldAlert,
  User,
  X,
} from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import {
  type AirSensitivity,
  type SavedLocation,
  useUserSession,
} from '../context/UserSessionContext'
import type { GeoSearchResult, LocationAirData } from '../types/airQuality'
import { isCoordinateLocationName } from '../utils/airIndicator'
import { TAP_PRESS } from '../utils/motion'
import { ProfileModal } from './ProfileModal'

interface ProfileMenuProps {
  data: LocationAirData
  isAtDefault: boolean
  onSelectLocation: (result: GeoSearchResult) => void
  onResetToDefault: () => void
}

const SENSITIVITY_OPTIONS: {
  id: AirSensitivity
  label: string
  hint: string
}[] = [
  { id: 'general', label: 'Umum', hint: 'Notif mulai AQI > 100' },
  { id: 'sensitive', label: 'Sensitif', hint: 'Ketat, AQI > 50' },
  { id: 'outdoor', label: 'Outdoor', hint: 'PM2.5 > 35 / suhu ≥ 32°C' },
]

const GLASS_POPOVER_STYLE: CSSProperties = {
  background:
    'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(248, 250, 252, 0.56) 100%)',
  backdropFilter: 'blur(24px) saturate(190%)',
  WebkitBackdropFilter: 'blur(24px) saturate(190%)',
  border: '1px solid rgba(255, 255, 255, 0.8)',
  boxShadow:
    '0 22px 52px -12px rgba(15, 23, 42, 0.22), inset 0 1px 1px rgba(255, 255, 255, 0.95)',
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'A'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

export function ProfileMenu({
  data,
  isAtDefault,
  onSelectLocation,
  onResetToDefault,
}: ProfileMenuProps) {
  const shouldReduceMotion = useReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const {
    user,
    displayName,
    bio,
    avatarImage,
    hasCustomAvatar,
    sensitivity,
    savedLocations,
    signInWithCredential,
    signOut,
    setSensitivity,
    toggleSaveLocation,
    removeSavedLocation,
    isLocationSaved,
  } = useUserSession()

  const [isOpen, setIsOpen] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)

  const hasClientId = Boolean(
    (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim(),
  )

  useEffect(() => {
    setAvatarFailed(false)
  }, [avatarImage])

  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const currentLocationLabel = isAtDefault
    ? 'FMIPA UGM, DI Yogyakarta'
    : isCoordinateLocationName(data.locationName)
      ? `Area Terpilih (${data.lat.toFixed(2)}, ${data.lon.toFixed(2)})`
      : data.locationName

  const currentCountry = isAtDefault
    ? 'Indonesia'
    : data.locationName.split(',').slice(-1)[0]?.trim() || ''

  const alreadySaved = isLocationSaved(data.lat, data.lon)
  const activeSensitivityMeta =
    SENSITIVITY_OPTIONS.find((opt) => opt.id === sensitivity) ??
    SENSITIVITY_OPTIONS[0]

  const showFilledAvatar = Boolean(user || hasCustomAvatar)

  const handleGoogleSuccess = (response: CredentialResponse) => {
    setLoginError(null)
    if (!response.credential) {
      setLoginError('Token login Google tidak diterima. Coba lagi.')
      return
    }
    const ok = signInWithCredential(response.credential)
    if (!ok) {
      setLoginError('Gagal membaca data profil Google.')
    }
  }

  const handleJumpToSaved = (loc: SavedLocation) => {
    const isDefaultCoord =
      Math.abs(loc.lat - -7.7666) < 0.002 &&
      Math.abs(loc.lon - 110.3765) < 0.002
    if (isDefaultCoord) {
      onResetToDefault()
    } else {
      onSelectLocation({
        id: Math.abs(Math.round(loc.lat * 1000 + loc.lon * 1000)),
        name: loc.name.split(',')[0].trim() || loc.name,
        country: loc.country,
        latitude: loc.lat,
        longitude: loc.lon,
      })
    }
    setIsOpen(false)
  }

  const openFullProfile = () => {
    setIsOpen(false)
    setIsModalOpen(true)
  }

  return (
    <div ref={containerRef} className="relative">
      <motion.button
        type="button"
        whileTap={TAP_PRESS}
        onClick={() => {
          setLoginError(null)
          setIsOpen((prev) => !prev)
        }}
        aria-label={user ? `Akun ${displayName}` : 'Masuk atau atur profil'}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={
          user ? `${displayName} (${user.email})` : 'Profil & Preferensi Airis'
        }
        className={`relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
          showFilledAvatar
            ? 'border-white/90 bg-[#0F172A] shadow-xs ring-1 ring-[#0F172A]/12'
            : isOpen
              ? 'border-[#CBD5E1] bg-[#F1F5F9] text-[#0F172A]'
              : 'border-white/80 bg-white/75 text-[#334155] shadow-xs hover:bg-white hover:text-[#0F172A]'
        }`}
      >
        {showFilledAvatar ? (
          avatarImage && !avatarFailed ? (
            <img
              src={avatarImage}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <span className="text-xs font-bold tracking-tight text-white">
              {getInitials(displayName)}
            </span>
          )
        ) : (
          <User
            className="h-[18px] w-[18px]"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-label="Profil dan Preferensi Airis"
            initial={
              shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.96 }
            }
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={GLASS_POPOVER_STYLE}
            className="pointer-events-auto absolute top-full right-0 z-[1250] mt-2.5 w-[min(calc(100vw-2rem),340px)] overflow-hidden rounded-2xl"
          >
            <div className="border-b border-white/60 bg-white/25 p-4">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={openFullProfile}
                      title="Ubah foto & profil"
                      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/90 bg-[#0F172A] shadow-xs ring-1 ring-[#0F172A]/10 transition-transform hover:scale-105"
                    >
                      {avatarImage && !avatarFailed ? (
                        <img
                          src={avatarImage}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-bold text-white">
                          {getInitials(displayName)}
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold tracking-[-0.015em] text-[#0F172A]">
                        {displayName}
                      </p>
                      <p className="truncate text-[11px] text-[#475569]">
                        {bio || user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={signOut}
                      title="Keluar dari akun Google"
                      aria-label="Keluar dari akun Google"
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/75 bg-white/65 text-[#475569] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2]/90 hover:text-[#DC2626]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={openFullProfile}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/80 bg-white/70 px-3 py-2 text-xs font-semibold text-[#0F172A] shadow-2xs transition-colors hover:bg-white/95"
                  >
                    <Settings2
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>Atur Profil & Foto</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-bold tracking-[-0.015em] text-[#0F172A]">
                      Masuk ke Airis
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#475569]">
                      Hubungkan akun Google untuk menyimpan lokasi favorit dan
                      ambang peringatan udaramu.
                    </p>
                  </div>

                  {hasClientId ? (
                    <div className="flex justify-center pt-0.5">
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() =>
                          setLoginError('Login Google dibatalkan atau gagal.')
                        }
                        shape="pill"
                        theme="outline"
                        size="medium"
                        text="signin_with"
                        width="290"
                      />
                    </div>
                  ) : (
                    <p className="rounded-xl border border-[#FDE68A] bg-[#FEFCE8]/90 px-3 py-2 text-[11px] text-[#854D0E]">
                      Tambahkan <code>VITE_GOOGLE_CLIENT_ID</code> ke{' '}
                      <code>.env</code> lalu restart server dev.
                    </p>
                  )}

                  {loginError && (
                    <p className="text-[11px] font-medium text-[#DC2626]">
                      {loginError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={openFullProfile}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/80 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] transition-colors hover:bg-white/95"
                  >
                    <Settings2
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>Atur Profil & Foto (Tamu)</span>
                  </button>
                </div>
              )}
            </div>

            <div className="border-b border-white/55 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-tight text-[#0F172A]">
                  <ShieldAlert
                    className="h-3.5 w-3.5 text-[#0F766E]"
                    aria-hidden="true"
                  />
                  <span>Sensitivitas Peringatan</span>
                </span>
                <span className="text-[10px] font-medium text-[#475569]">
                  {activeSensitivityMeta.hint}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-full border border-white/65 bg-white/40 p-1">
                {SENSITIVITY_OPTIONS.map((opt) => {
                  const isActive = sensitivity === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSensitivity(opt.id)}
                      className={`cursor-pointer rounded-full py-1.5 text-[11px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-white/95 text-[#0F172A] shadow-2xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-tight text-[#0F172A]">
                  Lokasi Tersimpan
                </span>

                <button
                  type="button"
                  onClick={() =>
                    toggleSaveLocation({
                      name: currentLocationLabel,
                      country: currentCountry,
                      lat: data.lat,
                      lon: data.lon,
                    })
                  }
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    alreadySaved
                      ? 'bg-[#0F766E]/12 text-[#0F766E] hover:bg-[#0F766E]/20'
                      : 'border border-white/75 bg-white/65 text-[#0F172A] hover:bg-white/90'
                  }`}
                >
                  {alreadySaved ? (
                    <>
                      <BookmarkCheck
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>Tersimpan</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Simpan lokasi ini</span>
                    </>
                  )}
                </button>
              </div>

              {savedLocations.length === 0 ? (
                <p className="mt-2.5 rounded-xl border border-dashed border-white/80 bg-white/40 px-3 py-3 text-center text-[11px] text-[#475569]">
                  Belum ada lokasi favorit. Simpan lokasi aktif untuk akses
                  cepat satu klik.
                </p>
              ) : (
                <ul className="mt-2.5 max-h-[168px] space-y-1.5 overflow-y-auto">
                  {savedLocations.map((loc) => (
                    <li
                      key={loc.id}
                      className="flex items-center gap-1.5 rounded-xl border border-white/75 bg-white/60 px-2.5 py-2 transition-colors hover:bg-white/90"
                    >
                      <button
                        type="button"
                        onClick={() => handleJumpToSaved(loc)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                      >
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-[#0F766E]"
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-medium text-[#0F172A]">
                          {loc.name}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => removeSavedLocation(loc.id)}
                        aria-label={`Hapus ${loc.name} dari favorit`}
                        className="cursor-pointer rounded-lg p-1 text-[#64748B] transition-colors hover:bg-white/80 hover:text-[#DC2626]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ProfileModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        data={data}
        currentLocationLabel={currentLocationLabel}
        currentCountry={currentCountry}
        onJumpToSaved={handleJumpToSaved}
      />
    </div>
  )
}