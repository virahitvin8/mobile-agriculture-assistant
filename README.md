<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=shark&color=5B7B3A:F5F0E8&height=220&section=header&text=Krishti&fontSize=80&fontColor=2C2418&animation=fadeIn&fontAlignY=40&desc=AI-Powered%20Mobile%20Agriculture%20Assistant&descAlignY=55&descAlign=62&descSize=18" />

  [![GitHub Stars](https://img.shields.io/github/stars/virahitvin8/mobile-agriculture-assistant?style=for-the-badge&logo=github&logoColor=white&color=5B7B3A)](https://github.com/virahitvin8/mobile-agriculture-assistant)
  [![GitHub Forks](https://img.shields.io/github/forks/virahitvin8/mobile-agriculture-assistant?style=for-the-badge&logo=github&logoColor=white&color=5B7B3A)](https://github.com/virahitvin8/mobile-agriculture-assistant)
  [![GitHub License](https://img.shields.io/github/license/virahitvin8/mobile-agriculture-assistant?style=for-the-badge&logo=github&logoColor=white&color=5B7B3A)](https://github.com/virahitvin8/mobile-agriculture-assistant)
  [![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-brightgreen?style=for-the-badge&logo=github&logoColor=white&color=4A7C4F)](https://github.com/virahitvin8/mobile-agriculture-assistant)
  [![GitHub last commit](https://img.shields.io/github/last-commit/virahitvin8/mobile-agriculture-assistant?style=for-the-badge&logo=git&logoColor=white&color=5B7B3A)](https://github.com/virahitvin8/mobile-agriculture-assistant)
  [![Website](https://img.shields.io/website?url=https%3A%2F%2Fkrishti.vercel.app&style=for-the-badge&logo=vercel&logoColor=white&color=5B7B3A)](https://krishti.vercel.app)

  <h3>🌾 Transforming satellite data into farming decisions — fully open-source, offline-first, zero cost</h3>

  <p align="center">
    <a href="#-features">Features</a> •
    <a href="#-live-demo">Live Demo</a> •
    <a href="#-tech-stack">Tech Stack</a> •
    <a href="#-free-apis-integrated">Free APIs</a> •
    <a href="#-play-store-deployment">Play Store</a> •
    <a href="#-contributing">Contributing</a> •
    <a href="#-inspirations">Inspirations</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB&style=flat-square" />
    <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white&style=flat-square" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?logo=tailwind-css&logoColor=white&style=flat-square" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=flat-square" />
    <img src="https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white&style=flat-square" />
    <img src="https://img.shields.io/badge/Capacitor-119EFF?logo=capacitor&logoColor=white&style=flat-square" />
    <img src="https://img.shields.io/badge/Sentinel--2-1C6E1F?logo=esa&logoColor=white&style=flat-square" />
    <img src="https://img.shields.io/badge/Gemini-4285F4?logo=google&logoColor=white&style=flat-square" />
  </p>
</div>

---

## 🌿 Overview

**Krishti** (कृष्टि — derived from Sanskrit for "agriculture") is a **Progressive Web App** that brings professional satellite-based crop monitoring to every farmer's pocket. Built entirely with **free and open-source** tools — no paid subscriptions, no hidden costs.

> *"Every farmer deserves satellite intelligence. Krishti makes it free."*

---

## 🚀 Live Demo

| Platform | URL | Status |
|----------|-----|--------|
| 🌐 Web (Vercel) | [krishti.vercel.app](https://krishti.vercel.app) | [![Vercel](https://img.shields.io/badge/Deployed-5B7B3A?logo=vercel&logoColor=white)](https://krishti.vercel.app) |
| 📱 Play Store | *Coming soon* | [![Play Store](https://img.shields.io/badge/Play_Store-Coming_Soon-414141?logo=google-play&logoColor=white)](https://play.google.com/store/apps/details?id=com.virahitvin8.krishti) |
| 📦 GitHub | [github.com/virahitvin8/mobile-agriculture-assistant](https://github.com/virahitvin8/mobile-agriculture-assistant) | ⭐ |

---

## ✨ Features

### 🛰️ Satellite-Powered Crop Monitoring
| Feature | Source | Description |
|---------|--------|-------------|
| **NDVI** | Sentinel-2 B4/B8 · 10m | Crop health / vegetation density |
| **NDWI** | Sentinel-2 B3/B8 · 10m | Water stress detection |
| **EVI / SAVI / MSAVI** | Sentinel-2 | Enhanced vegetation indices |
| **GNDVI** | Sentinel-2 B3/B8 · 10m | Chlorophyll content |
| **LAI (est.)** | Sentinel-2 model | Leaf area index |
| **LST** | Thermal IR | Land surface temperature |
| **SAR σ°** | Sentinel-1 C-band · 20m | Soil moisture proxy |

### 📊 Dashboard Views
- **🌱 Farmer View** — Plain-language explanations of satellite data with actionable recommendations
- **🧠 Smart View** — Advanced metrics with trends, IoT sensor relay integration
- **🗺️ GIS Mode** — Professional satellite indices with toggle layers, raster statistics, KML/CSV/GeoJSON export

### 🤖 AI Field Advisor
- Ask questions in plain language: *"Why is my crop yellowing in the north-west corner?"*
- Structured analysis with: **Finding → Method → Causes → Action → Confidence Score**
- **🌐 Multilingual** — Translate responses to Telugu (తెలుగు) / Hindi (हिंदी) via LibreTranslate

### 🌤️ Weather Intelligence
- 7-day forecast with agri-specific metrics
- Growing Degree Days (GDD), Evapotranspiration (ET₀)
- Heat stress alerts, frost risk, UV index
- Powered by **Open-Meteo** (free, no API key)

### 📍 GPS Field Mapping
- Real-time compass with heading (device orientation)
- Waypoint collection with coordinate modes (DD / DMS / UTM)
- Field boundary polygon → area calculation in hectares
- Export to **KML / CSV / GeoJSON** (compatible with QGIS, ArcGIS)

### 📱 PWA & Mobile First
- Offline-first with IndexedDB localStorage
- Installable on any device (Android/iOS/Desktop)
- Auto-updating service worker
- Capacitor wrapper for Play Store release

## 📸 App Screenshots
*(Screenshots will be added here post-release)*

## 👨‍💻 Author
**Akshit Vinay**
✉️ Email: akshitvinay4636@gmail.com

---

## 🛠️ Tech Stack

<div align="center">

| Category | Technology | Badge |
|----------|-----------|-------|
| **Core** | React 18, TypeScript, Vite 6 | ![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) |
| **Styling** | Tailwind CSS 4, Shadcn UI, Motion | ![Tailwind](https://img.shields.io/badge/Tailwind-38B2AC?logo=tailwind-css&logoColor=white) |
| **Data Viz** | Recharts, SVG | ![Charts](https://img.shields.io/badge/Recharts-FF6B6B?logo=chartdotjs&logoColor=white) |
| **PWA** | Vite PWA Plugin, Workbox | ![PWA](https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white) |
| **Mobile** | Capacitor 8 | ![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?logo=capacitor&logoColor=white) |
| **Deploy** | Vercel, GitHub Actions | ![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white) |

</div>

### Design System
- **Palette:** Warm earthy tones — cream `#F5F0E8`, olive `#5B7B3A`, terracotta `#D48A30`
- **Typography:** Plus Jakarta Sans (body), JetBrains Mono (data)
- **Components:** Shadcn UI + custom cult-ui inspired animated components

---

## 🔌 Free APIs Integrated

Krishti uses **zero-cost APIs** exclusively. Here's the stack:

| API | Purpose | Free Tier | Key Required |
|-----|---------|-----------|:------------:|
| [Sentinel Hub](https://www.sentinel-hub.com/) | Satellite imagery processing | 30-day trial, renewable | ✅ |
| [Open-Meteo](https://open-meteo.com/) | Weather forecasts | Unlimited, no key | ❌ |
| [SoilGrids](https://www.isric.org/explore/soilgrids) | Soil data (pH, SOC, texture) | Unlimited, no key | ❌ |
| [Open-Elevation](https://open-elevation.com/) | Elevation / DEM | Unlimited, no key | ❌ |
| [LibreTranslate](https://libretranslate.com/) | AI translation (Te/Hi/En) | Self-hostable, free | ❌ |
| [Gemini 2.0 Flash](https://ai.google.dev/) | AI Advisor intelligence | 60 req/min free | ✅ |
| [Google Maps Static](https://developers.google.com/maps) | Map tiles | $200/mo credit | ✅ |
| [OpenStreetMap](https://nominatim.org/) | Reverse geocoding | Unlimited, no key | ❌ |

### 📚 More Free Resources
- **[public-apis/public-apis](https://github.com/public-apis/public-apis)** — 2,800+ free APIs across 50+ categories
- **[public-api-lists/public-api-lists](https://github.com/public-api-lists/public-api-lists)** — 700+ categorized free APIs with JSON API
- **[ripienaar/free-for-dev](https://github.com/ripienaar/free-for-dev)** — 127K⭐ reference for free dev tools
- **[free-llm-api-keys](https://github.com/alistaitsacle/free-llm-api-keys)** — Free LLM API keys for AI features

---

## 📦 Quick Start

```bash
# Clone
git clone https://github.com/virahitvin8/mobile-agriculture-assistant.git
cd mobile-agriculture-assistant

# Install (using pnpm)
pnpm install

# Set up environment
cp .env.example .env
# Edit .env with your API keys

# Development
pnpm dev

# Build for production
pnpm build
```

---

## 📱 Play Store Deployment

```bash
# Build web app
pnpm build

# Sync Capacitor Android project
npx cap sync android

# Open in Android Studio → Build AAB
npx cap open android
```

Full guide: [`plans/krishti-playstore-deployment-guide.md`](./plans/krishti-playstore-deployment-guide.md)

| Step | Cost | Tool |
|------|:----:|------|
| Developer Account | **$25** (one-time) | Google Play Console |
| PWA → Android Wrapper | **Free** | PWABuilder / Bubblewrap |
| Hosting | **Free** (100GB) | Netlify or Vercel |
| All APIs | **Free** | See table above |

---

## 🧠 Inspirations & Credits

Krishti stands on the shoulders of giants. This project was built by studying and integrating patterns from:

### Profile & README Tools
| Tool | Feature Used |
|------|-------------|
| [capsule-render](https://github.com/kyechan99/capsule-render) | Dynamic SVG headers/footers |
| [github-readme-stats](https://github.com/anuraghazra/github-readme-stats) | Live repo stats cards |
| [metrics](https://github.com/lowlighter/metrics) | GitHub activity infographics |
| [Badges4-README](https://github.com/alexandresanlim/Badges4-README.md-Profile) | Badge styling |
| [readme-ai](https://github.com/eli64s/readme-ai) | AI-powered README structure |
| [awesome-readme](https://github.com/matiassingers/awesome-readme) | README best practices |
| [gh-profile-readme-generator](https://github.com/rahuldkjain/github-profile-readme-generator) | Profile layout inspiration |
| [readme-md-generator](https://github.com/kefranabg/readme-md-generator) | Interactive README generation |
| [github-profile-3d-contrib](https://github.com/yoshi389111/github-profile-3d-contrib) | 3D contribution calendar design |
| [pixel-profile](https://github.com/LuciNyan/pixel-profile) | Pixel-art profile image inspiration |
| [github-profile-readme-generator](https://github.com/arturssmirnovs/github-profile-readme-generator) | Profile layout grid patterns |

### Open-Source Libraries
| Library | Integration |
|---------|-------------|
| [cult-ui](https://github.com/nolly-studio/cult-ui) | Animated toggles, glassmorphism cards, AI message patterns |
| [Shadcn UI](https://ui.shadcn.com/) | Radix-based accessible components |
| [Logto](https://github.com/logto-io/logto) (future) | Self-hosted OIDC authentication |
| [farmOS](https://github.com/farmOS/farmOS) | Farm data model reference |

### Free API Resources
- **[public-apis/public-apis](https://github.com/public-apis/public-apis)** — 2,800+ free APIs
- **[LibreTranslate](https://github.com/LibreTranslate/LibreTranslate)** — Self-hosted translation
- **[free-llm-api-keys](https://github.com/alistaitsacle/free-llm-api-keys)** — Free AI models

### Learning & Reference
- **[The-Complete-FAANG-Preparation](https://github.com/AkashSingh3031/The-Complete-FAANG-Preparation)** — DSA & system design reference
- **[Jetpack Compose Resources](https://github.com/androiddevnotes/awesome-jetpack-compose-learning-resources)** — Future native Android migration path
- **[skill-from-masters](https://github.com/GBSOSS/skill-from-masters)** — Skill development framework
- **[beautify-github-profile](https://github.com/rzashakeri/beautify-github-profile)** — Profile beautification

---

## 🤝 Contributing

Contributions are what make the open-source community amazing. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📈 GitHub Stats

<div align="center">

  <img src="https://github-readme-stats.vercel.app/api/pin/?username=virahitvin8&repo=mobile-agriculture-assistant&theme=gruvbox&hide_border=true&bg_color=F5F0E8&title_color=5B7B3A&text_color=2C2418&icon_color=5B7B3A" width="49%" />
  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=virahitvin8&repo=mobile-agriculture-assistant&layout=compact&theme=gruvbox&hide_border=true&bg_color=F5F0E8&title_color=5B7B3A&text_color=2C2418" width="49%" />

  <img src="https://capsule-render.vercel.app/api?type=soft&color=5B7B3A&height=120&section=footer&text=Made%20with%20%E2%9D%A4%EF%B8%8F%20for%20farmers&fontSize=24&fontColor=FFFFFF" width="100%" />

</div>
