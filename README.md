# Airis: Air Quality Monitoring

A real-time air quality and weather monitoring web application featuring a summary dashboard and a full-screen interactive map mode. The default reference location is set to **FMIPA UGM, DI Yogyakarta** (`-7.7666, 110.3765`), with support for searching and monitoring cities across Indonesia and worldwide.

## Key Features

- **Air Quality Summary (US AQI & PM2.5):** Displays the US AQI score, status category (`Safe`, `Moderate`, `Unsafe`), `PM2.5` concentration, and the last updated timestamp.
- **6 Real-Time Parameters:** Tracks `PM2.5`, `Temperature`, `Humidity`, `PM10`, `CO`, and `NO₂`, complete with 12-hour sparklines and threshold indicators (Indonesian PP No. 22/2021 & WHO guidelines).
- **Forecasts & Trends up to 30 Days:** Interactive area charts (`24 Hours`, `7 Days`, `30 Days`) for `PM2.5`, `Temperature`, and `Humidity`, accompanied by WMO code-based weather condition icons.
- **Interactive Map Mode:** Full-screen Leaflet map canvas with click-to-select coordinates, nearby city pins, and a collapsible detail sidebar (desktop) / bottom drawer (mobile).
- **City Rankings & Directory:** US AQI comparisons across Indonesia and globally, instant city search, and per-city metric summaries.
- **Notification Center & User Profile:** Air quality alerts tailored by sensitivity level (`General`, `Sensitive`, `Outdoor`), periodic desktop notifications every 3 hours, saved favorite locations (`localStorage`), plus optional Google OAuth sign-in and profile photo cropping.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling & Animations:** Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, Lucide React
- **Maps & Data Visualization:** Leaflet, React Leaflet, Recharts
- **Optional Authentication:** `@react-oauth/google`

## Running Locally

### Prerequisites
- Node.js 18+ and npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (Optional)
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Supported environment variables:

| Variable | Requirement | Description |
| :--- | :--- | :--- |
| `VITE_CARTO_API_KEY` | Optional | API key for the CARTO Voyager basemap. If left empty, the map automatically falls back to standard OpenStreetMap tiles. |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Client ID for the Sign in with Google feature. Guest mode remains fully functional without this variable. |

### 3. Development & Build Commands
```bash
# Start the dev server
npm run dev

# Run TypeScript type checking
npx tsc --noEmit

# Build for production
npm run build

# Preview the production build
npm run preview
```

## Data Sources & Attribution

- **Air Quality & Weather:** [Open-Meteo Air Quality & Weather Forecast API](https://open-meteo.com/en/docs/air-quality-api)
- **Location Search / Geocoding:** [Nominatim OpenStreetMap](https://nominatim.openstreetmap.org/) & Open-Meteo Geocoding API
- **Map Tiles:** [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors & [CARTO](https://carto.com/attributions)

## License

This project is released under the [MIT](LICENSE) License.
