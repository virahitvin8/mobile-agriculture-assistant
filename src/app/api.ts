// src/app/api.ts
import { MapLayer } from './App'; // We will need to export MapLayer from App.tsx or move types to a types.ts

const SH_CLIENT_ID     = import.meta.env.VITE_SH_CLIENT_ID;
const SH_CLIENT_SECRET = import.meta.env.VITE_SH_CLIENT_SECRET;

// ── Sentinel Hub Authentication ─────────────────────────────────────────────
let shToken: string | null = null;
let shTokenExpiry: number = 0;

export async function getSentinelHubToken() {
  if (shToken && Date.now() < shTokenExpiry) {
    return shToken;
  }

  const response = await fetch('https://services.sentinel-hub.com/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: SH_CLIENT_ID,
      client_secret: SH_CLIENT_SECRET,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to authenticate with Sentinel Hub');
  }

  const data = await response.json();
  shToken = data.access_token;
  shTokenExpiry = Date.now() + (data.expires_in - 60) * 1000; 
  return shToken;
}

// ── Sentinel Hub Evalscripts ────────────────────────────────────────────────
const EVALSCRIPTS: Record<string, string> = {
  ndvi: `
    //VERSION=3
    function setup() { return { input: ["B04", "B08", "dataMask"], output: { bands: 4 } }; }
    function evaluatePixel(sample) {
      let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
      let val = ndvi;
      if (val < 0) return [0, 0, 0, sample.dataMask]; // Water/Snow
      if (val < 0.2) return [0.8, 0.8, 0.8, sample.dataMask]; // Bare soil
      if (val < 0.4) return [0.6, 0.8, 0.2, sample.dataMask]; // Sparse vegetation
      if (val < 0.6) return [0.2, 0.6, 0.2, sample.dataMask]; // Moderate vegetation
      return [0.1, 0.4, 0.1, sample.dataMask]; // Dense vegetation
    }
  `,
  ndwi: `
    //VERSION=3
    function setup() { return { input: ["B03", "B08", "dataMask"], output: { bands: 4 } }; }
    function evaluatePixel(sample) {
      let ndwi = (sample.B03 - sample.B08) / (sample.B03 + sample.B08);
      // NDWI color mapping
      if (ndwi < -0.1) return [0.8, 0.3, 0.1, sample.dataMask]; // Dry
      if (ndwi < 0.1) return [0.9, 0.8, 0.5, sample.dataMask]; // Moderate
      return [0.1, 0.5, 0.9, sample.dataMask]; // Wet
    }
  `
};

export async function fetchSentinelImagery(lat: number, lng: number, layer: string) {
  const token = await getSentinelHubToken();
  
  // Calculate bounding box roughly 1km around the coordinate
  const offset = 0.005;
  const bbox = [lng - offset, lat - offset, lng + offset, lat + offset];

  const evalscript = EVALSCRIPTS[layer] || EVALSCRIPTS['ndvi']; // fallback

  const payload = {
    input: {
      bounds: {
        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" },
        bbox: bbox
      },
      data: [{ type: "sentinel-2-l2a", dataFilter: { timeRange: { from: "2026-05-01T00:00:00Z", to: "2026-07-01T00:00:00Z" } } }]
    },
    output: { width: 512, height: 512, responses: [{ identifier: "default", format: { type: "image/png" } }] },
    evalscript: evalscript
  };

  const response = await fetch('https://services.sentinel-hub.com/api/v1/process', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Accept': 'image/png'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error('Failed to fetch imagery');
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

// ── Open-Meteo Weather API ──────────────────────────────────────────────────
export async function fetchWeather(lat: number, lng: number) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch weather");
  return res.json();
}

// ── LibreTranslate API ──────────────────────────────────────────────────────
// Open-source machine translation, can be self-hosted. Using a public mirror for demo.
export async function translateText(text: string, targetLang: string = "te") {
  const url = "https://libretranslate.com/translate";
  try {
    const res = await fetch(url, {
      method: "POST",
      body: JSON.stringify({
        q: text,
        source: "en",
        target: targetLang,
        format: "text"
      }),
      headers: { "Content-Type": "application/json" }
    });
    if (!res.ok) throw new Error("Translation failed");
    const data = await res.json();
    return data.translatedText;
  } catch (error) {
    console.error("LibreTranslate Error:", error);
    return text; // Fallback to english
  }
}

// ── Google AdMob (Capacitor) ────────────────────────────────────────────────
import { AdMob, BannerAdOptions, BannerAdSize, BannerAdPosition } from '@capacitor-community/admob';

export async function initAdMob() {
  try {
    await AdMob.initialize({
      requestTrackingAuthorization: true,
      testingDevices: ['2077ef9a63d2b398840261c8221a0c9b'],
      initializeForTesting: true,
    });
    console.log('AdMob initialized');
  } catch (error) {
    console.error('Failed to initialize AdMob', error);
  }
}

export async function showBannerAd() {
  try {
    const options: BannerAdOptions = {
      adId: 'ca-app-pub-3940256099942544/6300978111', // Google Test Ad Unit ID
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: true,
    };
    await AdMob.showBanner(options);
  } catch (error) {
    console.error('Failed to show banner ad', error);
  }
}
