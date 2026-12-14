# Airis: Air Quality Monitoring

Aplikasi web pemantauan kualitas udara dan kondisi cuaca waktu nyata dengan beranda ringkasan serta mode peta interaktif layar penuh. Titik acuan awal berada di area **FMIPA UGM, DI Yogyakarta** (`-7.7666, 110.3765`) dan mendukung pencarian maupun pemantauan kota di Indonesia serta dunia.

## Fitur Utama

- **Ringkasan Kualitas Udara (US AQI & PM2.5):** Menampilkan skor US AQI, kategori status (`Aman`, `Sedang`, `Tidak Aman`), konsentrasi `PM2.5`, dan waktu pembaruan terakhir.
- **6 Parameter Real-Time:** Memantau `PM2.5`, `Suhu`, `Kelembapan`, `PM10`, `CO`, dan `NO₂` lengkap dengan *sparkline* 12 jam dan indikator ambang batas (PP No. 22/2021 & pedoman WHO).
- **Prakiraan & Tren Hingga 30 Hari:** Grafik area interaktif (`24 Jam`, `7 Hari`, `30 Hari`) untuk `PM2.5`, `Suhu`, dan `Kelembapan`, disertai ikon kondisi cuaca berbasis kode WMO.
- **Mode Peta Interaktif:** Kanvas peta Leaflet layar penuh dengan pemilihan koordinat lewat klik peta, pin kota sekitar, dan *detail sidebar* (desktop) / *bottom drawer* (mobile) yang dapat dibuka-tutup.
- **Peringkat & Direktori Kota:** Perbandingan US AQI Indonesia maupun global, pencarian kota instan, serta ringkasan metrik per kota.
- **Pusat Notifikasi & Profil Pengguna:** Peringatan kualitas udara berdasarkan sensitivitas (`Umum`, `Sensitif`, `Outdoor`), notifikasi desktop berkala tiap 3 jam, penyimpanan lokasi favorit (`localStorage`), serta opsional login Google OAuth dan crop foto profil.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling & Animasi:** Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, Lucide React
- **Peta & Visualisasi Data:** Leaflet, React Leaflet, Recharts
- **Autentikasi Opsional:** `@react-oauth/google`

## Menjalankan Proyek Secara Lokal

### Prasyarat
- Node.js 18+ dan npm

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment (Opsional)
Salin file `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```

Variabel lingkungan yang didukung:

| Variabel | Sifat | Keterangan |
| :--- | :--- | :--- |
| `VITE_CARTO_API_KEY` | Opsional | API key basemap CARTO Voyager. Jika dikosongkan, peta otomatis menggunakan tile OpenStreetMap standar. |
| `VITE_GOOGLE_CLIENT_ID` | Opsional | Google OAuth 2.0 Client ID untuk fitur masuk dengan akun Google. Mode tamu tetap berfungsi tanpa variabel ini. |

### 3. Perintah Pengembangan & Build
```bash
# Jalankan dev server
npm run dev

# Cek tipe TypeScript
npx tsc --noEmit

# Build produksi
npm run build

# Pratinjau hasil build
npm run preview
```

## Sumber Data & Atribusi

- **Kualitas Udara & Cuaca:** [Open-Meteo Air Quality & Weather Forecast API](https://open-meteo.com/en/docs/air-quality-api)
- **Pencarian Lokasi / Geocoding:** [Nominatim OpenStreetMap](https://nominatim.openstreetmap.org/) & Open-Meteo Geocoding API
- **Lapisan Peta:** [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors & [CARTO](https://carto.com/attributions)

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).
