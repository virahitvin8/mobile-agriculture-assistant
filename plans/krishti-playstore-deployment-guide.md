# Krishti — Play Store Deployment Guide
## Free & Open-Source Pipeline | Zero Cost

---

## Overview: How a PWA goes to the Play Store

Your Vite React PWA needs to be **wrapped in an Android shell** to be accepted on the Play Store. The industry-standard free approach is **Trusted Web Activity (TWA)** generated via **PWABuilder** (Microsoft, free) or **Bubblewrap** (Google, free).

```
┌─────────────────────────────────────────────────────────────┐
│  STEP 1: Host your PWA (Netlify/GitHub Pages — FREE)        │
│  STEP 2: Generate signed Android App (PWABuilder — FREE)   │
│  STEP 3: Create Play Console account ($25 one-time)         │
│  STEP 4: Upload AAB, fill store listing, submit             │
└─────────────────────────────────────────────────────────────┘
```

---

## STEP 1: Host the PWA (Free)

Choose ONE:

### Option A: Netlify (Recommended — easiest for PWA)
```
1. Go to https://netlify.com
2. Sign up with GitHub
3. Click "Import from Git" → Select krishti repo
4. Build command: pnpm build
5. Publish directory: dist/
6. Deploy → You get https://krishti.netlify.app
```

### Option B: GitHub Pages
```
1. Git push → Settings → Pages → Source: GitHub Actions
2. Create .github/workflows/deploy.yml (script provided below)
3. Deploys to https://virahitvin8.github.io/mobile-agriculture-assistant/
```

---

## STEP 2: Generate Android App (Free — PWABuilder)

### 2a. Generate Signed Android App Bundle (AAB)

1. Go to **https://pwabuilder.com**
2. Enter your hosted PWA URL (e.g., https://krishti.netlify.app)
3. Click "Generate Package" → Android
4. ⚠️ You need a **digital signing key**:

```bash
# Generate a keystore on your computer (Java required)
keytool -genkey -v -keystore krishti-release-key.keystore \
  -alias krishti -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass YOUR_PASSWORD -keypass YOUR_PASSWORD \
  -dname "CN=Krishti, OU=Agriculture, O=YourOrg, L=City, ST=State, C=IN"
```

5. PWABuilder will ask for this keystore → Submit
6. Downloads: **app-release.aab** (for Play Store) + **app-release.apk** (for testing)

### 2b. Alternative: Bubblewrap CLI (if PWABuilder fails)

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://krishti.netlify.app/manifest.webmanifest
bubblewrap build
# Output: app-release-signed.aab
```

---

## STEP 3: Play Console Setup

### 3a. Create Google Play Developer Account
1. Go to **https://play.google.com/console**
2. Pay **$25 USD one-time** registration fee
3. Complete account details (developer name, contact info)

### 3b. Create App Listing
```
1. Click "Create app"
2. Name: Krishti - Agriculture Assistant
3. Default language: English (India)
4. App or game: App
5. Free or Paid: Free
6. Select "I confirm" checkboxes
7. Click "Create app"
```

### 3c. Fill Store Listing

**Short description (80 chars max):**
```
AI-powered satellite agriculture assistant for farmers
```

**Full description:**
```
Krishti is an intelligent precision agriculture platform that converts complex satellite data into simple farming decisions.

KEY FEATURES:

🌱 CROP HEALTH — NDVI-based health monitoring with plain-language explanations. "Your crop health is excellent" instead of "NDVI = 0.74"

💧 WATER STRESS — Detect water deficit using NDWI. Get irrigation recommendations with exact mm amounts

🌤 WEATHER — 7-day forecast with agri-specific metrics: evapotranspiration, heat stress, growing degree days, frost risk

🤖 AI ADVISOR — Powered by Gemini 2.0 Flash. Ask questions in plain language: "Why is my crop yellow?" Get answers backed by satellite data

🛰 ADVANCED GIS — Professional satellite indices: NDVI, NDWI, EVI, SAVI, GNDVI, MSAVI, LAI, FAPAR, LST, SAR, DEM, Slope. Download as KML/CSV/GeoJSON

🗺 GPS FIELD MAPPING — Walk your field boundary, mark waypoints, calculate area in hectares. Export for QGIS/ArcGIS

🌾 FARM MANAGEMENT — Add multiple farms, track crop stages, monitor yield estimates, view historical trends

🔔 REAL-TIME ALERTS — Water stress detection, heat stress warnings, rain forecasts, pest risk notifications

DATA SOURCES:
• Sentinel-2 (ESA) — 10 m resolution, 5-day revisit
• Sentinel-1 SAR — Soil moisture proxy
• Open-Meteo — Free weather data
• SoilGrids (ISRIC) — Soil pH, organic carbon, texture
• SRTM (NASA) — Elevation, slope, aspect
• Gemini 2.0 Flash — AI-powered advice

Languages: English (Telugu & Hindi coming soon)
```

**Screenshots (required):**
```
Take 8 screenshots from a Chrome phone emulator (390x844):
1. Home screen with farms
2. Dashboard with health cards
3. GIS mode with toggle layers
4. Satellite map view
5. Weather screen with 7-day forecast
6. AI Advisor chat
7. GPS field mapping with compass
8. Alerts screen
```

**Graphics:**
```
• Icon: 512x512 PNG (use public/favicon.svg as reference)
• Feature graphic: 1024x500 PNG
• Screenshots: 8 x (1080x1920 or 1080x2340) PNG
```

**Categorization:**
```
• Category: Agriculture
• Tags: farming, satellite, gis, weather, crop health, ndvi
• Content rating: Everyone
• Target audience: India (primary), global
• Privacy Policy: Create at https://app.termsfeed.com (free)
```

---

## STEP 4: App Content & Publishing

### 4a. App Signing
```
1. In Play Console → Release → Setup → App Integrity
2. Choose "Let Google manage your signing key" (recommended)
3. Or upload your own keystore
```

### 4b. Upload AAB
```
1. Release → Production → Create new release
2. Upload app-release.aab (from PWABuilder step 2)
3. Enter release name: "1.0.0"
4. Enter release notes (see below)
```

**Release notes v1.0.0:**
```
• Real-time crop health monitoring using Sentinel-2 satellite data
• Water stress detection with irrigation recommendations
• 7-day weather forecasts with agricultural metrics
• AI-powered field advisor answering questions in plain language
• Advanced GIS mode with NDVI, NDWI, EVI, SAVI and 15+ indices
• GPS field mapping with compass, waypoints, and area calculation
• KML/CSV/GeoJSON export for QGIS and ArcGIS
• PWA auto-updates — no manual downloads needed
• Free, open-source, and privacy-first with local storage
```

### 4c. Pricing & Distribution
```
• Free (no ads)
• Available in all countries
• Contains ads: No
```

### 4d. Submit for Review
```
1. Review checklist → Check all items
2. Click "Send for review"
3. Wait 24-48 hours for Google's review
```

---

## STEP 5: Post-Launch Updates

### Automatic Updates (Codeless — handled by PWA)
Since the service worker uses `registerType: 'autoUpdate'`, every time you:
1. Make code changes
2. Push to GitHub
3. Netlify auto-deploys
→ Users get the update automatically next time they open the app

### Pushing Manual Updates to Play Store
```
1. Make changes → pnpm build → test
2. Bit push to GitHub
3. If you changed the wrapper: rebuild AAB via PWABuilder
4. Play Console → Release → Production → New release
5. Upload new AAB
6. Set version code +1, version name "1.0.1"
7. Submit
```

---

## COST BREAKDOWN (All Free)

| Item | Cost |
|------|------|
| Google Play Developer Account | $25 (one-time) |
| PWABuilder / Bubblewrap | Free |
| Netlify hosting | Free (100GB bandwidth) |
| GitHub | Free |
| Sentinel Hub | Free tier |
| Google Maps API | $200 free credit/month |
| Gemini API | Free tier (60 queries/min) |
| Open-Meteo | Free |
| SoilGrids | Free |
| **TOTAL** | **$25 one-time** |

---

## TROUBLESHOOTING

**"Digital Asset Links validation failed"**
→ Your TWA needs a `assetlinks.json` file. Netlify users:
→ Add `public/.well-known/assetlinks.json` with the SHA256 fingerprint from your keystore

**"App not installed" on device**
→ Ensure the PWA URL is HTTPS
→ Check manifest has proper icons
→ Install via APK first (not Play Store) to test

**"PWA features not working in TWA"**
→ Some Android WebView limitations:
  - DeviceOrientation API may need user gesture
  - Fullscreen APIs work differently
  - Test on real device before Play Store submission

---

## AUTOMATION SCRIPT: GitHub Actions Deploy

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Netlify
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
        with:
          version: 9
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      - uses: nwtgck/actions-netlify@v2
        with:
          publish-dir: './dist'
          production-branch: main
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: "pages"
  cancel-in-progress: false
jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
        with:
          version: 9
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      - uses: actions/configure-pages@v3
      - uses: actions/upload-pages-artifact@v2
        with:
          path: './dist'
      - id: deployment
        uses: actions/deploy-pages@v2
```
