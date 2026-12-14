import { type CredentialResponse, GoogleLogin } from '@react-oauth/google'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Bookmark,
  BookmarkCheck,
  Camera,
  Check,
  LogOut,
  MapPin,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  ShieldAlert,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import {
  type ChangeEvent,
  type PointerEvent,
  type WheelEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import {
  type AirSensitivity,
  type SavedLocation,
  makeSavedLocationId,
  useUserSession,
} from '../context/UserSessionContext'
import type { LocationAirData } from '../types/airQuality'

interface ProfileModalProps {
  isOpen: boolean
  onClose: () => void
  data: LocationAirData
  currentLocationLabel: string
  currentCountry: string
  onJumpToSaved: (loc: SavedLocation) => void
}

interface CropSession {
  src: string
  naturalWidth: number
  naturalHeight: number
  zoom: number
  offsetX: number
  offsetY: number
}

const CROP_VIEW_SIZE = 240
const CROP_OUTPUT_SIZE = 320
const MIN_ZOOM = 1
const MAX_ZOOM = 3

const SENSITIVITY_OPTIONS: {
  id: AirSensitivity
  label: string
  threshold: string
  description: string
}[] = [
  {
    id: 'general',
    label: 'Umum',
    threshold: 'AQI > 100 · PM2.5 > 55 µg/m³',
    description:
      'Peringatan lonceng muncul saat udara melewati standar baku mutu harian.',
  },
  {
    id: 'sensitive',
    label: 'Sensitif',
    threshold: 'AQI > 50 · PM2.5 > 15 µg/m³',
    description:
      'Ambang peringatan lebih ketat untuk asma, alergi, anak, atau lansia.',
  },
  {
    id: 'outdoor',
    label: 'Aktif Outdoor',
    threshold: 'PM2.5 > 35 µg/m³ · Suhu ≥ 32°C',
    description:
      'Fokus peringatan dini untuk olahraga luar ruang dan paparan suhu panas.',
  },
]

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'A'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

function clampCropOffset(
  naturalWidth: number,
  naturalHeight: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
): { x: number; y: number } {
  const baseScale = CROP_VIEW_SIZE / Math.min(naturalWidth, naturalHeight)
  const dispW = naturalWidth * baseScale * zoom
  const dispH = naturalHeight * baseScale * zoom
  const maxX = Math.max(0, (dispW - CROP_VIEW_SIZE) / 2)
  const maxY = Math.max(0, (dispH - CROP_VIEW_SIZE) / 2)
  return {
    x: Math.min(maxX, Math.max(-maxX, offsetX)),
    y: Math.min(maxY, Math.max(-maxY, offsetY)),
  }
}

function loadImageFile(file: File): Promise<{
  src: string
  naturalWidth: number
  naturalHeight: number
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = () => {
      const src = String(reader.result)
      const img = new Image()
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'))
      img.onload = () => {
        resolve({
          src,
          naturalWidth: img.naturalWidth || img.width,
          naturalHeight: img.naturalHeight || img.height,
        })
      }
      img.src = src
    }
    reader.readAsDataURL(file)
  })
}

function renderCroppedDataUrl(session: CropSession): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onerror = () => reject(new Error('Gagal memproses hasil crop.'))
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = CROP_OUTPUT_SIZE
      canvas.height = CROP_OUTPUT_SIZE
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas tidak tersedia.'))
        return
      }

      const baseScale =
        CROP_VIEW_SIZE / Math.min(session.naturalWidth, session.naturalHeight)
      const scale = baseScale * session.zoom
      const dispW = session.naturalWidth * scale
      const dispH = session.naturalHeight * scale
      const imgLeft = (CROP_VIEW_SIZE - dispW) / 2 + session.offsetX
      const imgTop = (CROP_VIEW_SIZE - dispH) / 2 + session.offsetY

      const sx = -imgLeft / scale
      const sy = -imgTop / scale
      const sSize = CROP_VIEW_SIZE / scale

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(
        img,
        sx,
        sy,
        sSize,
        sSize,
        0,
        0,
        CROP_OUTPUT_SIZE,
        CROP_OUTPUT_SIZE,
      )
      resolve(canvas.toDataURL('image/jpeg', 0.88))
    }
    img.src = session.src
  })
}

export function ProfileModal({
  isOpen,
  onClose,
  data,
  currentLocationLabel,
  currentCountry,
  onJumpToSaved,
}: ProfileModalProps) {
  const shouldReduceMotion = useReducedMotion()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragOriginRef = useRef<{
    pointerX: number
    pointerY: number
    startOffsetX: number
    startOffsetY: number
  } | null>(null)

  const {
    user,
    displayName,
    rawCustomAvatar,
    bio,
    sensitivity,
    savedLocations,
    signInWithCredential,
    signOut,
    savePreferences,
  } = useUserSession()

  const [draftName, setDraftName] = useState(displayName)
  const [draftBio, setDraftBio] = useState(bio)
  const [draftCustomAvatar, setDraftCustomAvatar] = useState(rawCustomAvatar)
  const [draftSensitivity, setDraftSensitivity] =
    useState<AirSensitivity>(sensitivity)
  const [draftSavedLocations, setDraftSavedLocations] =
    useState<SavedLocation[]>(savedLocations)

  const [cropSession, setCropSession] = useState<CropSession | null>(null)
  const [isDraggingCrop, setIsDraggingCrop] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [loginError, setLoginError] = useState<string | null>(null)
  const [avatarFailed, setAvatarFailed] = useState(false)

  const hasClientId = Boolean(
    (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim(),
  )

  useEffect(() => {
    if (!isOpen) return
    setDraftName(displayName)
    setDraftBio(bio)
    setDraftCustomAvatar(rawCustomAvatar)
    setDraftSensitivity(sensitivity)
    setDraftSavedLocations(savedLocations)
    setCropSession(null)
    setIsDraggingCrop(false)
    setUploadError(null)
    setLoginError(null)
    setAvatarFailed(false)
  }, [bio, displayName, isOpen, rawCustomAvatar, savedLocations, sensitivity])

  const previewAvatarSrc = draftCustomAvatar || user?.picture || ''

  useEffect(() => {
    setAvatarFailed(false)
  }, [previewAvatarSrc])

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cropSession) {
          setCropSession(null)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [cropSession, isOpen, onClose])

  const hasUnsavedChanges = useMemo(() => {
    const cleanName = draftName.trim()
    const savedName = displayName.trim()
    const sameLocations =
      draftSavedLocations.length === savedLocations.length &&
      draftSavedLocations.every(
        (loc, idx) => loc.id === savedLocations[idx]?.id,
      )
    return (
      cleanName !== savedName ||
      draftBio.trim() !== bio.trim() ||
      draftCustomAvatar !== rawCustomAvatar ||
      draftSensitivity !== sensitivity ||
      !sameLocations
    )
  }, [
    bio,
    displayName,
    draftBio,
    draftCustomAvatar,
    draftName,
    draftSavedLocations,
    draftSensitivity,
    rawCustomAvatar,
    savedLocations,
    sensitivity,
  ])

  if (typeof document === 'undefined') return null

  const alreadySavedInDraft = draftSavedLocations.some(
    (item) =>
      Math.abs(item.lat - data.lat) < 0.004 &&
      Math.abs(item.lon - data.lon) < 0.004,
  )

  const activeSensitivity =
    SENSITIVITY_OPTIONS.find((opt) => opt.id === draftSensitivity) ??
    SENSITIVITY_OPTIONS[0]

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploadError(null)
    if (!file.type.startsWith('image/')) {
      setUploadError('Pilih file gambar (JPG, PNG, atau WebP).')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError('Ukuran foto maksimal 8 MB.')
      return
    }

    try {
      const loaded = await loadImageFile(file)
      setCropSession({
        src: loaded.src,
        naturalWidth: loaded.naturalWidth,
        naturalHeight: loaded.naturalHeight,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      })
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal membuka file foto.',
      )
    }
  }

  const updateCropZoom = (nextZoomRaw: number) => {
    setCropSession((prev) => {
      if (!prev) return null
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoomRaw))
      const clamped = clampCropOffset(
        prev.naturalWidth,
        prev.naturalHeight,
        nextZoom,
        prev.offsetX,
        prev.offsetY,
      )
      return { ...prev, zoom: nextZoom, offsetX: clamped.x, offsetY: clamped.y }
    })
  }

  const handleCropPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!cropSession) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDraggingCrop(true)
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: cropSession.offsetX,
      startOffsetY: cropSession.offsetY,
    }
  }

  const handleCropPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current || !cropSession) return
    const dx = e.clientX - dragOriginRef.current.pointerX
    const dy = e.clientY - dragOriginRef.current.pointerY
    const clamped = clampCropOffset(
      cropSession.naturalWidth,
      cropSession.naturalHeight,
      cropSession.zoom,
      dragOriginRef.current.startOffsetX + dx,
      dragOriginRef.current.startOffsetY + dy,
    )
    setCropSession((prev) =>
      prev ? { ...prev, offsetX: clamped.x, offsetY: clamped.y } : null,
    )
  }

  const handleCropPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    dragOriginRef.current = null
    setIsDraggingCrop(false)
  }

  const handleCropWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!cropSession) return
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.12 : 0.12
    updateCropZoom(cropSession.zoom + delta)
  }

  const handleApplyCrop = async () => {
    if (!cropSession) return
    setUploadError(null)
    try {
      const croppedDataUrl = await renderCroppedDataUrl(cropSession)
      setDraftCustomAvatar(croppedDataUrl)
      setCropSession(null)
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal menyimpan hasil crop.',
      )
    }
  }

  const handleToggleDraftLocation = () => {
    const targetId = makeSavedLocationId(data.lat, data.lon)
    setDraftSavedLocations((prev) => {
      const exists = prev.some(
        (item) =>
          item.id === targetId ||
          (Math.abs(item.lat - data.lat) < 0.004 &&
            Math.abs(item.lon - data.lon) < 0.004),
      )
      if (exists) {
        return prev.filter(
          (item) =>
            item.id !== targetId &&
            (Math.abs(item.lat - data.lat) >= 0.004 ||
              Math.abs(item.lon - data.lon) >= 0.004),
        )
      }
      return [
        {
          id: targetId,
          name: currentLocationLabel,
          country: currentCountry,
          lat: data.lat,
          lon: data.lon,
        },
        ...prev,
      ].slice(0, 8)
    })
  }

  const handleRemoveDraftLocation = (id: string) => {
    setDraftSavedLocations((prev) => prev.filter((item) => item.id !== id))
  }

  const handleSaveAll = () => {
    const cleanedName = draftName.trim()
    savePreferences({
      customName: cleanedName === (user?.name ?? '') ? '' : cleanedName,
      customAvatar: draftCustomAvatar,
      bio: draftBio.trim(),
      sensitivity: draftSensitivity,
      savedLocations: draftSavedLocations,
    })
    onClose()
  }

  const handleGoogleSuccess = (response: CredentialResponse) => {
    setLoginError(null)
    if (!response.credential) {
      setLoginError('Token login Google tidak diterima.')
      return
    }
    if (!signInWithCredential(response.credential)) {
      setLoginError('Gagal membaca profil Google.')
    }
  }

  const cropPreviewMetrics = cropSession
    ? (() => {
        const baseScale =
          CROP_VIEW_SIZE /
          Math.min(cropSession.naturalWidth, cropSession.naturalHeight)
        const scale = baseScale * cropSession.zoom
        const dispW = cropSession.naturalWidth * scale
        const dispH = cropSession.naturalHeight * scale
        return {
          width: dispW,
          height: dispH,
          left: (CROP_VIEW_SIZE - dispW) / 2 + cropSession.offsetX,
          top: (CROP_VIEW_SIZE - dispH) / 2 + cropSession.offsetY,
        }
      })()
    : null

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pengaturan Profil Lengkap Airis"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isFullscreen ? '0px' : '16px',
          }}
        >
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.48)',
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
            }}
          />

          <motion.div
            initial={
              shouldReduceMotion ? false : { opacity: 0, y: 14, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.97 }
            }
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'relative',
              zIndex: 1,
              width: isFullscreen ? '100vw' : '100%',
              maxWidth: isFullscreen ? '100vw' : '540px',
              height: isFullscreen ? '100dvh' : 'auto',
              maxHeight: isFullscreen ? '100dvh' : 'min(88dvh, 740px)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              borderRadius: isFullscreen ? '0px' : '24px',
              backgroundColor: '#FFFFFF',
              border: isFullscreen ? 'none' : '1px solid #E5E7EB',
              boxShadow: isFullscreen
                ? 'none'
                : '0 28px 70px -16px rgba(15, 23, 42, 0.32)',
            }}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F8FAFC] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold tracking-[-0.02em] text-[#0F172A]">
                    Profil & Preferensi
                  </h2>
                  {hasUnsavedChanges && (
                    <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                      Belum disimpan
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Atur foto profil, nama tampilan, ambang peringatan, dan lokasi
                  favorit.
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsFullscreen((prev) => !prev)}
                  aria-label={
                    isFullscreen ? 'Keluar layar penuh' : 'Tampilkan layar penuh'
                  }
                  title={isFullscreen ? 'Perkecil tampilan' : 'Layar penuh'}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup pengaturan profil"
                  title="Tutup"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              className="px-5 py-5 sm:px-6"
              style={{ flex: '1 1 auto', overflowY: 'auto' }}
            >
              <div
                style={{
                  maxWidth: isFullscreen ? '980px' : '100%',
                  margin: '0 auto',
                }}
                className={
                  isFullscreen
                    ? 'grid gap-6 md:grid-cols-12 md:items-start'
                    : 'space-y-5'
                }
              >
                <div
                  className={
                    isFullscreen ? 'space-y-5 md:col-span-6' : 'space-y-5'
                  }
                >
                  <section className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {cropSession && cropPreviewMetrics ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#0F172A]">
                              Sesuaikan Posisi & Ukuran Foto
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                              <Move className="h-3 w-3" aria-hidden="true" />
                              <span>Geser gambar atau atur zoom di bawah</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCropSession(null)}
                            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                          >
                            Batal
                          </button>
                        </div>

                        <div className="flex justify-center">
                          <div
                            onPointerDown={handleCropPointerDown}
                            onPointerMove={handleCropPointerMove}
                            onPointerUp={handleCropPointerUp}
                            onPointerCancel={handleCropPointerUp}
                            onWheel={handleCropWheel}
                            style={{
                              position: 'relative',
                              width: CROP_VIEW_SIZE,
                              height: CROP_VIEW_SIZE,
                              overflow: 'hidden',
                              borderRadius: '18px',
                              backgroundColor: '#0F172A',
                              cursor: isDraggingCrop ? 'grabbing' : 'grab',
                              touchAction: 'none',
                              userSelect: 'none',
                            }}
                          >
                            <img
                              src={cropSession.src}
                              alt="Pratinjau crop"
                              draggable={false}
                              style={{
                                position: 'absolute',
                                left: cropPreviewMetrics.left,
                                top: cropPreviewMetrics.top,
                                width: cropPreviewMetrics.width,
                                height: cropPreviewMetrics.height,
                                maxWidth: 'none',
                                pointerEvents: 'none',
                                userSelect: 'none',
                              }}
                            />

                            <div
                              aria-hidden="true"
                              style={{
                                position: 'absolute',
                                inset: '8px',
                                borderRadius: '9999px',
                                border: '2px solid rgba(255, 255, 255, 0.92)',
                                boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.55)',
                                pointerEvents: 'none',
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-3 px-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateCropZoom(cropSession.zoom - 0.2)
                            }
                            aria-label="Perkecil foto"
                            className="cursor-pointer rounded-lg p-1 text-[#475569] hover:bg-[#E2E8F0]"
                          >
                            <ZoomOut className="h-4 w-4" aria-hidden="true" />
                          </button>

                          <input
                            type="range"
                            min={MIN_ZOOM}
                            max={MAX_ZOOM}
                            step={0.02}
                            value={cropSession.zoom}
                            onChange={(e) =>
                              updateCropZoom(Number(e.target.value))
                            }
                            aria-label="Zoom foto profil"
                            className="h-1.5 flex-1 cursor-pointer accent-[#0F172A]"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              updateCropZoom(cropSession.zoom + 0.2)
                            }
                            aria-label="Perbesar foto"
                            className="cursor-pointer rounded-lg p-1 text-[#475569] hover:bg-[#E2E8F0]"
                          >
                            <ZoomIn className="h-4 w-4" aria-hidden="true" />
                          </button>

                          <span className="w-10 text-right text-[11px] font-semibold text-[#475569] tabular-nums">
                            {cropSession.zoom.toFixed(1)}x
                          </span>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:bg-[#F1F5F9]"
                          >
                            Ganti File
                          </button>
                          <button
                            type="button"
                            onClick={handleApplyCrop}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D9488]"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Terapkan Crop</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                          <div className="relative mx-auto shrink-0 sm:mx-0">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              title="Upload & crop foto profil"
                              style={{
                                width: 76,
                                height: 76,
                                backgroundColor: '#0F172A',
                              }}
                              className="group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-white shadow-md"
                            >
                              {previewAvatarSrc && !avatarFailed ? (
                                <img
                                  src={previewAvatarSrc}
                                  alt={draftName || displayName}
                                  referrerPolicy="no-referrer"
                                  onError={() => setAvatarFailed(true)}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-xl font-bold tracking-tight text-white">
                                  {getInitials(draftName || displayName)}
                                </span>
                              )}

                              <span
                                className="absolute inset-0 flex items-center justify-center text-white opacity-0 transition-opacity group-hover:opacity-100"
                                style={{
                                  backgroundColor: 'rgba(15, 23, 42, 0.48)',
                                }}
                              >
                                <Camera
                                  className="h-5 w-5"
                                  aria-hidden="true"
                                />
                              </span>
                            </button>
                          </div>

                          <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                            <div>
                              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                <p className="truncate text-sm font-bold text-[#0F172A]">
                                  {draftName.trim() || displayName}
                                </p>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    user
                                      ? 'bg-[#DCFCE7] text-[#15803D]'
                                      : 'bg-[#E2E8F0] text-[#475569]'
                                  }`}
                                >
                                  {user ? 'Google Terhubung' : 'Mode Tamu'}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-[#64748B]">
                                {user?.email ||
                                  'Data profil tersimpan di browser ini'}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B]"
                              >
                                <Upload
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Upload & Crop Foto</span>
                              </button>

                              {draftCustomAvatar && (
                                <button
                                  type="button"
                                  onClick={() => setDraftCustomAvatar('')}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                                >
                                  <RotateCcw
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {user ? 'Pakai Foto Google' : 'Hapus Foto'}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {!user && hasClientId && (
                          <div className="mt-4 border-t border-[#E2E8F0] pt-3.5">
                            <p className="mb-2 text-[11px] font-medium text-[#64748B]">
                              Hubungkan akun Google:
                            </p>
                            <GoogleLogin
                              onSuccess={handleGoogleSuccess}
                              onError={() =>
                                setLoginError(
                                  'Login Google dibatalkan atau gagal.',
                                )
                              }
                              shape="pill"
                              theme="outline"
                              size="medium"
                              text="signin_with"
                            />
                            {loginError && (
                              <p className="mt-1.5 text-xs font-medium text-[#DC2626]">
                                {loginError}
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    {uploadError && (
                      <p className="mt-2.5 text-xs font-medium text-[#DC2626]">
                        {uploadError}
                      </p>
                    )}
                  </section>

                  <section className="space-y-2.5">
                    <h3 className="text-xs font-bold tracking-wide text-[#0F172A] uppercase">
                      Identitas Tampilan
                    </h3>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#475569]">
                          Nama Tampilan
                        </span>
                        <input
                          type="text"
                          value={draftName}
                          maxLength={48}
                          onChange={(e) => setDraftName(e.target.value)}
                          placeholder="Nama panggilanmu"
                          className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#0F766E]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#475569]">
                          Bio / Aktivitas Singkat
                        </span>
                        <input
                          type="text"
                          value={draftBio}
                          maxLength={60}
                          onChange={(e) => setDraftBio(e.target.value)}
                          placeholder="Mis. Lari pagi · Yogyakarta"
                          className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#0F766E]"
                        />
                      </label>
                    </div>
                  </section>
                </div>

                <div
                  className={
                    isFullscreen ? 'space-y-5 md:col-span-6' : 'space-y-5'
                  }
                >
                  <section className="space-y-2.5">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert
                        className="h-4 w-4 text-[#0F766E]"
                        aria-hidden="true"
                      />
                      <h3 className="text-xs font-bold tracking-wide text-[#0F172A] uppercase">
                        Sensitivitas Peringatan Udara
                      </h3>
                    </div>

                    <div className="grid grid-cols-3 gap-1 rounded-full bg-[#F1F5F9] p-1">
                      {SENSITIVITY_OPTIONS.map((opt) => {
                        const isActive = draftSensitivity === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDraftSensitivity(opt.id)}
                            className={`cursor-pointer rounded-full py-2 text-xs font-semibold transition-all ${
                              isActive
                                ? 'bg-white text-[#0F172A] shadow-xs'
                                : 'text-[#64748B] hover:text-[#0F172A]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          Mode {activeSensitivity.label}
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0F766E] ring-1 ring-[#E2E8F0] tabular-nums">
                          {activeSensitivity.threshold}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                        {activeSensitivity.description}
                      </p>
                    </div>
                  </section>

                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold tracking-wide text-[#0F172A] uppercase">
                        Lokasi Tersimpan ({draftSavedLocations.length}/8)
                      </h3>

                      <button
                        type="button"
                        onClick={handleToggleDraftLocation}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
                          alreadySavedInDraft
                            ? 'bg-[#CCFBF1] text-[#0F766E]'
                            : 'bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]'
                        }`}
                      >
                        {alreadySavedInDraft ? (
                          <>
                            <BookmarkCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Lokasi aktif tersimpan</span>
                          </>
                        ) : (
                          <>
                            <Bookmark
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Simpan lokasi saat ini</span>
                          </>
                        )}
                      </button>
                    </div>

                    {draftSavedLocations.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-4 text-center text-xs text-[#64748B]">
                        Belum ada lokasi tersimpan. Klik{' '}
                        <strong className="font-semibold text-[#0F172A]">
                          Simpan lokasi saat ini
                        </strong>{' '}
                        untuk akses cepat 1 klik dari beranda atau peta penuh.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {draftSavedLocations.map((loc) => (
                          <li
                            key={loc.id}
                            className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 transition-colors hover:border-[#CBD5E1]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onJumpToSaved(loc)
                                onClose()
                              }}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                            >
                              <MapPin
                                className="h-4 w-4 shrink-0 text-[#0F766E]"
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#0F172A]">
                                  {loc.name}
                                </p>
                                <p className="text-[10px] text-[#94A3B8] tabular-nums">
                                  {loc.lat.toFixed(4)}, {loc.lon.toFixed(4)}
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveDraftLocation(loc.id)}
                              aria-label={`Hapus ${loc.name}`}
                              className="cursor-pointer rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#F8FAFC] px-5 py-3.5 sm:px-6">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    signOut()
                    onClose()
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#64748B]">
                  {hasUnsavedChanges
                    ? 'Klik Simpan Perubahan untuk menerapkan'
                    : 'Tersimpan di perangkat'}
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold text-[#64748B] transition-colors hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                >
                  {hasUnsavedChanges ? 'Batal' : 'Tutup'}
                </button>
                <button
                  type="button"
                  disabled={!hasUnsavedChanges || Boolean(cropSession)}
                  onClick={handleSaveAll}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}