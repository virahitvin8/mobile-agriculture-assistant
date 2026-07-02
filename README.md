<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=081a10&height=200&section=header&text=Krishti%20App&fontSize=70&fontColor=4caf7a&animation=fadeIn&fontAlignY=38&desc=Satellite-based%20Precision%20Agriculture&descAlignY=51&descAlign=62" />

  # Krishti: AI-Powered Mobile Agriculture Assistant 🌾
  
  [![Vercel Deployment](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
  [![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)]()
  [![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=Vite&logoColor=white)]()
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)]()
  [![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)]()
  [![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)]()

  *An open-source, offline-first agricultural toolkit designed to bring satellite insights directly to farmers.*
</div>

---

## 🌟 Features (Inspired by Top FOSS Repos)

Krishti integrates the best open-source practices to deliver a seamless agricultural management experience:

- **🛰️ Satellite-Powered GIS Data:** Live integrations with Sentinel Hub to fetch NDVI, Moisture, and Canopy health indexes.
- **☁️ Hyper-Local Weather:** Powered by Open-Meteo for 7-day forecasting and real-time agrometeorological insights (GDD, ET₀).
- **📴 Offline-First "Handy GPS" Architecture:** Built as a Progressive Web App (PWA) using IndexedDB. User data is strictly saved on-device with zero overlapping—requiring no mandatory cloud accounts.
- **🌱 FarmOS Data Structures:** Adopts the structured logging and asset management standards of the open-source FarmOS ecosystem.
- **📡 IoT Sensor Relay:** Ready to intake local hardware telemetry (LoRa/ESP-NOW) mirroring the `Farm-Data-Relay-System`.
- **🌐 LibreTranslate Integration:** Native integration capabilities to dynamically translate agricultural advice into local languages like Telugu and Hindi.

## 🛠️ Tech Stack & Badges (Inspired by Badges4-README)

- **Frontend Core:** React 18, Vite, TypeScript
- **Styling:** Tailwind CSS, custom deep-forest theme (`#081a10`), Plus Jakarta Sans
- **Mobile Wrapper:** Capacitor (for Google Play Store export)
- **Monetization:** AdMob (Capacitor Community Plugin)
- **Deployment:** Vercel (Web), GitHub Actions (CI/CD)

## 📦 Installation & Setup (Inspired by readme-md-generator)

### 1. Web PWA Deployment (Vercel)
The project includes a `vercel.json` file. Connecting this repository to Vercel will automatically build and deploy the web version.

### 2. Native Mobile Development (Capacitor)
To build the Android APK/AAB for the Play Store:
```bash
# Install dependencies
pnpm install

# Build the Vite project
pnpm build

# Sync the web assets to the native Android project
npx cap sync android

# Open Android Studio to build the AAB file
npx cap open android
```

## 💰 Monetization Integration
Krishti is equipped to support **Google AdMob** for monetization via the `@capacitor-community/admob` plugin. 
To enable ads:
1. Create an AdMob account and register an Android App.
2. Initialize AdMob in the root of the app when running natively.

---

<div align="center">
  <img src="https://github-readme-stats.vercel.app/api/pin/?username=virahitvin8&repo=mobile-agriculture-assistant&theme=radical" alt="Repo Stats" />
</div>

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=081a10&height=100&section=footer" />
</div>
