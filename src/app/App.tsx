import { useState, useEffect, useRef, useId } from "react";
import {
  Home, LayoutDashboard, Navigation, Bot, MoreHorizontal,
  Plus, Trash2, ChevronRight, ChevronLeft, Satellite, Layers,
  Download, ArrowUp, ArrowDown, X, Send, Mic, Activity,
  Check, MapPin, Share2, Bell, CloudSun, TrendingUp, LogOut,
  Eye, EyeOff, Map, Info, FileText, AlertCircle, CheckCircle,
  AlertTriangle, Crosshair, Languages
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { fetchSentinelImagery, fetchWeather, translateText } from "./api";
import { AnimatedToggle } from "./components/ui/animated-toggle";
import { DirectionAwareTabs } from "./components/ui/direction-aware-tabs";
import { AIMessageCard } from "./components/ui/ai-message-card";
import { GlassCard, GlassCardContent } from "./components/ui/glass-card";

// ── Design tokens ─────────────────────────────────────────────────────────────
// Warm Earthy Palette — readable in sunlight, natural & trustworthy
const C = {
  bg:      "#F5F0E8",    // warm cream background
  surface: "#FFFFFF",    // white card surface
  panel:   "#E0D8C8",    // warm panel — distinct from bg
  border:  "rgba(0,0,0,0.09)",
  divider: "rgba(0,0,0,0.05)",
  text:    "#2C2418",    // dark brown text
  muted:   "#8B7D6B",   // warm gray
  faint:   "#8B7D6B",   // lighter warm gray — readable in sunlight
  primary: "#5B7B3A",   // olive green — earth & growth
  pLight:  "rgba(91,123,58,0.12)",    // light primary bg
  amber:   "#D48A30",   // warm amber — visible for alerts
  aLight:  "rgba(212,138,48,0.12)",    // light amber bg
  red:     "#B8453A",   // terracotta red
  rLight:  "rgba(184,69,58,0.12)",    // light red bg
  green:   "#4A7C4F",   // healthy green
  gLight:  "rgba(74,124,79,0.12)",    // light green bg
  mono:    "'JetBrains Mono', monospace",
  body:    "'Plus Jakarta Sans', system-ui, sans-serif",
};

// ── Types ─────────────────────────────────────────────────────────────────────
type Screen = "auth" | "home" | "map" | "dash" | "gps" | "ai" | "more";
type MoreSub = "weather" | "analytics" | "alerts" | null;
type DashMode = "farmer" | "smart" | "gis";
export type MapLayer =
  | "ndvi" | "gndvi" | "evi" | "savi" | "msavi" | "lai" | "fapar"
  | "lst" | "canopytemp" | "sar" | "dem" | "slope" | "aspect"
  | "soilmoist" | "humidity" | "vegfrac";
type DataTag = "satellite" | "weather" | "soil" | "model" | "entered" | "demo";

interface FarmLog { id: string; type: "observation" | "harvest" | "seeding" | "activity"; timestamp: string; notes: string; }
interface FarmSensor { id: string; type: "soil_moisture" | "temperature" | "humidity"; value: number; unit: string; lastReading: string; }

interface Farm {
  id: string; name: string; location: string; area: number;
  crop: string; stage: string; sowingDate?: string;
  health: number; risk: string; updated: string; lat: number; lng: number;
  logs?: FarmLog[];
  sensors?: FarmSensor[];
}
interface Waypoint {
  id: string; name: string; lat: number; lng: number; alt: number; timestamp: string;
}
interface Param {
  id: string; name: string; category: string; defaultOn: boolean;
  status: "good" | "caution" | "poor"; label: string; detail: string;
  metric: string; value: string; unit: string; src: string; srcDate: string;
  tag: DataTag; trend: "up" | "down" | "stable"; rec: string;
}
interface AlertItem {
  id: string; severity: "info" | "caution" | "critical";
  title: string; body: string; src: string; time: string;
}
interface Message {
  role: "user" | "ai"; text: string;
  structured?: { finding: string; method: string; causes: string[]; action: string; confidence: number; };
}
interface User { name: string; email: string; password: string; }

// ── useLocalStorage ───────────────────────────────────────────────────────────
function useLocalStorage<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [val, setVal] = useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : initial; }
    catch { return initial; }
  });
  const set = (newVal: T | ((p: T) => T)) => {
    setVal(prev => {
      const r = typeof newVal === "function" ? (newVal as (p: T) => T)(prev) : newVal;
      try { localStorage.setItem(key, JSON.stringify(r)); } catch {}
      return r;
    });
  };
  return [val, set];
}

// ── Auth helpers ──────────────────────────────────────────────────────────────
const hp = (p: string) => btoa(p);
const getUsers = (): User[] => { try { return JSON.parse(localStorage.getItem("k-users") || "[]"); } catch { return []; } };
const saveUsers = (u: User[]) => localStorage.setItem("k-users", JSON.stringify(u));

// ── Static data ───────────────────────────────────────────────────────────────
const INIT_FARMS: Farm[] = [
  { 
    id: "f1", name: "North Field", location: "Guntur District, Andhra Pradesh", area: 3.2, 
    crop: "Enter your crop", stage: "Enter crop stage", sowingDate: "", 
    health: 74, risk: "Moderate", updated: "24 Jun 2026", lat: 16.3067, lng: 80.4365,
    logs: [
      { id: "l1", type: "observation", timestamp: "2026-06-20", notes: "Initial field mapping completed." }
    ],
    sensors: [
      { id: "s1", type: "soil_moisture", value: 34, unit: "%", lastReading: "10 mins ago" },
      { id: "s2", type: "temperature", value: 31, unit: "°C", lastReading: "10 mins ago" }
    ]
  },
];

const INIT_WAYPOINTS: Waypoint[] = [
  { id: "w1", name: "NW Corner", lat: 16.3068, lng: 80.4362, alt: 12, timestamp: "2026-06-24 08:12" },
  { id: "w2", name: "NE Corner", lat: 16.3074, lng: 80.4371, alt: 11, timestamp: "2026-06-24 08:15" },
  { id: "w3", name: "SE Corner", lat: 16.3069, lng: 80.4379, alt: 13, timestamp: "2026-06-24 08:18" },
  { id: "w4", name: "SW Corner", lat: 16.3062, lng: 80.4370, alt: 12, timestamp: "2026-06-24 08:21" },
];

const PARAMS: Param[] = [
  { id: "crop_health", name: "Crop Vigour (NDVI)", category: "Vegetation", defaultOn: true, status: "good", label: "Good", detail: "Vegetation density is adequate for this crop stage.", metric: "NDVI", value: "0.74", unit: "", src: "Sentinel-2 B4/B8", srcDate: "24 Jun 2026", tag: "satellite", trend: "stable", rec: "No action required. Monitor next satellite pass in 5 days." },
  { id: "water_stress", name: "Water Stress (NDWI)", category: "Water", defaultOn: true, status: "caution", label: "Moderate stress", detail: "NDWI has declined from −0.12 to −0.19 over 6 days, indicating increasing water deficit.", metric: "NDWI", value: "−0.19", unit: "", src: "Sentinel-2 B3/B8", srcDate: "24 Jun 2026", tag: "satellite", trend: "down", rec: "Irrigate 10–12 mm within the next 48 hours. Prioritise the north-east quadrant." },
  { id: "soil_moisture", name: "Estimated Soil Moisture", category: "Soil", defaultOn: true, status: "caution", label: "Below optimal", detail: "Surface soil moisture estimated from SAR backscatter. Verify with soil probe.", metric: "SMC", value: "0.29", unit: "m³/m³", src: "Sentinel-1 SAR + model", srcDate: "22 Jun 2026", tag: "model", trend: "down", rec: "Monitor closely. If field probe confirms < 25%, irrigate before next scheduled pass." },
  { id: "temperature", name: "Land Surface Temperature", category: "Weather", defaultOn: true, status: "caution", label: "Elevated — 38 °C", detail: "LST is 4 °C above the 10-year June average for this district. Heat stress threshold is 35 °C.", metric: "LST", value: "38.2", unit: "°C", src: "Open-Meteo + SRTM", srcDate: "24 Jun 2026 06:00", tag: "weather", trend: "up", rec: "Avoid foliar spraying between 11:00–15:00. Ensure crop canopy is not stressed." },
  { id: "rain_forecast", name: "Rainfall Forecast", category: "Weather", defaultOn: true, status: "good", label: "18 mm — Friday", detail: "Open-Meteo 7-day forecast. Accuracy ±30% beyond 3 days. Ground verification recommended.", metric: "Precip", value: "18", unit: "mm", src: "Open-Meteo API", srcDate: "24 Jun 2026 06:00", tag: "weather", trend: "up", rec: "If forecast holds, defer irrigation by 48 hours. Do not apply fertiliser before rain." },
  { id: "humidity", name: "Relative Humidity", category: "Weather", defaultOn: false, status: "good", label: "61 % — Normal", detail: "Within optimal range for this crop stage. Disease risk is low.", metric: "RH", value: "61", unit: "%", src: "Open-Meteo API", srcDate: "24 Jun 2026 06:00", tag: "weather", trend: "stable", rec: "No action needed." },
  { id: "biomass", name: "Above-Ground Biomass (AGB)", category: "Vegetation", defaultOn: false, status: "good", label: "Estimated 4.6 t/ha", detail: "Derived from NDVI × crop model. Accuracy ±15%. Actual weight requires field sampling.", metric: "AGB", value: "4.6", unit: "t/ha", src: "NDVI model estimate", srcDate: "24 Jun 2026", tag: "model", trend: "stable", rec: "Consistent with expected biomass at this growth stage. Continue current management." },
  { id: "pest_risk", name: "Pest Risk Index", category: "Risk", defaultOn: false, status: "caution", label: "Moderate (conditions favourable)", detail: "Temperature 38 °C and humidity 61 % create conditions favourable for stem borer. No direct pest detection — this is a weather-based probability.", metric: "PRI", value: "Moderate", unit: "", src: "Weather conditions model", srcDate: "24 Jun 2026", tag: "model", trend: "up", rec: "Scout the field this week. Look for egg masses on lower leaf surface. Do not apply pesticide without field confirmation." },
  { id: "disease_risk", name: "Fungal Disease Risk", category: "Risk", defaultOn: false, status: "good", label: "Low risk", detail: "Low humidity and no prolonged wet periods in the past 7 days reduce fungal disease risk.", metric: "DRI", value: "Low", unit: "", src: "Weather conditions model", srcDate: "24 Jun 2026", tag: "model", trend: "stable", rec: "Continue monitoring. Risk increases if humidity exceeds 80% for more than 3 consecutive days." },
  { id: "flood_risk", name: "Flood Risk", category: "Risk", defaultOn: false, status: "good", label: "Low risk", detail: "DEM analysis shows adequate drainage gradient. Forecast 18 mm rain is within normal absorption capacity.", metric: "FRI", value: "Low", unit: "", src: "SRTM DEM + forecast", srcDate: "24 Jun 2026", tag: "model", trend: "stable", rec: "No action needed. Verify field drainage channels are clear before forecast rain." },
  { id: "growth_stage", name: "Crop Growth Stage", category: "Vegetation", defaultOn: true, status: "good", label: "As entered by you", detail: "Krishti does not automatically detect crop stage. You entered this information when adding the farm.", metric: "Stage", value: "—", unit: "", src: "Entered by farmer", srcDate: "Farm setup", tag: "entered", trend: "stable", rec: "Update the crop stage as your crop progresses to improve recommendation accuracy." },
];

const GIS_PARAMS = [
  { id: "g_ndvi", name: "NDVI", val: "0.74", unit: "", src: "Sentinel-2 B4/B8 · 10 m", date: "24 Jun 2026", note: "Good canopy vigour." },
  { id: "g_gndvi", name: "GNDVI", val: "0.66", unit: "", src: "Sentinel-2 B3/B8 · 10 m", date: "24 Jun 2026", note: "Chlorophyll content adequate." },
  { id: "g_ndwi", name: "NDWI", val: "−0.19", unit: "", src: "Sentinel-2 B3/B8 · 10 m", date: "24 Jun 2026", note: "Water deficit detected." },
  { id: "g_evi", name: "EVI", val: "0.62", unit: "", src: "Sentinel-2 B2/B4/B8 · 10 m", date: "24 Jun 2026", note: "Enhanced canopy index. Consistent with NDVI." },
  { id: "g_savi", name: "SAVI", val: "0.58", unit: "", src: "Sentinel-2 B4/B8 · 10 m", date: "24 Jun 2026", note: "Soil-adjusted. Good vegetation cover." },
  { id: "g_lai", name: "LAI", val: "3.8", unit: "m²/m²", src: "Sentinel-2 model · 10 m", date: "24 Jun 2026", note: "Leaf area within expected range." },
  { id: "g_lst", name: "LST", val: "38.2", unit: "°C", src: "Open-Meteo thermal + SRTM", date: "24 Jun 2026", note: "Elevated. 4 °C above 10-yr average." },
  { id: "g_sar", name: "SAR σ° (VV)", val: "−8.6", unit: "dB", src: "Sentinel-1 C-band · 20 m", date: "22 Jun 2026", note: "Moderate backscatter. Soil moisture proxy." },
  { id: "g_dem", name: "Elevation", val: "142", unit: "m", src: "SRTM 30 m · NASA", date: "Static", note: "Gentle terrain. Good drainage expected." },
  { id: "g_slope", name: "Slope", val: "1.2", unit: "°", src: "Derived from SRTM", date: "Static", note: "Near-flat. Low erosion risk." },
  { id: "g_soilmoist", name: "Soil Moisture (SAR est.)", val: "0.29", unit: "m³/m³", src: "Sentinel-1 + model · 20 m", date: "22 Jun 2026", note: "Below field capacity. Verify with probe." },
];

const ALERTS: AlertItem[] = [
  { id: "a1", severity: "caution", title: "Water Stress Increasing", body: "NDWI changed from −0.12 to −0.19 over 6 days (Sentinel-2, 18–24 Jun). Irrigation recommended within 48 hours.", src: "Sentinel-2 · NDWI", time: "24 Jun 2026" },
  { id: "a2", severity: "info", title: "Rain Forecast — Friday", body: "Open-Meteo forecasts 18 mm on 27 Jun. Consider delaying fertiliser application until after rainfall.", src: "Open-Meteo · 7-day", time: "24 Jun 2026" },
  { id: "a3", severity: "caution", title: "Heat Stress Conditions", body: "LST reached 38.2 °C today, 4 °C above the district average for June. Avoid spraying during peak heat (11:00–15:00).", src: "Open-Meteo · LST", time: "24 Jun 2026" },
  { id: "a4", severity: "info", title: "New Satellite Pass Available", body: "Sentinel-2 imagery from 24 Jun 2026 has been processed. All indices have been recalculated.", src: "ESA Sentinel-2", time: "24 Jun 2026" },
];

const CHAT_INIT: Message[] = [
  { role: "user", text: "My crop is showing yellowing in the north-west corner." },
  { role: "ai", text: "", structured: {
    finding: "Sentinel-2 data from 24 Jun 2026 shows NDVI of 0.61 in the north-west quadrant, compared to the field average of 0.74. This is a 17% reduction. The decline began approximately 14 days ago based on the 18 Jun pass (NDVI was 0.69 at that time).",
    method: "NDVI calculated from Sentinel-2 Band 8 (NIR) and Band 4 (Red). Spatial resolution 10 m. Cloud cover on this pass: 1.8%.",
    causes: ["Water stress (NDWI −0.21 in that quadrant, vs −0.14 field average)", "Nitrogen deficiency (consistent pattern shape)", "Early leaf blight (possible — verify with physical inspection)"],
    action: "1. Inspect the north-west corner physically within 24–48 hours.\n2. Check soil moisture with a probe at 10 cm depth.\n3. If soil is dry (< 25% VWC), irrigate with 12 mm before treating for other causes.\n4. If soil moisture is adequate, collect a leaf sample and compare to nitrogen deficiency symptoms.\n5. Do not apply pesticide or foliar feed without physical confirmation.",
    confidence: 71,
  }},
];

// ── NDVI grid ─────────────────────────────────────────────────────────────────
const NDVI_GRID = Array.from({ length: 18 }, (_, r) =>
  Array.from({ length: 15 }, (_, c) => {
    const x = c / 14, y = r / 17;
    const base = 0.72 - x * 0.32 - y * 0.14;
    const s1 = Math.exp(-((x - 0.72) ** 2 + (y - 0.42) ** 2) / 0.04) * 0.52;
    const s2 = Math.exp(-((x - 0.46) ** 2 + (y - 0.76) ** 2) / 0.03) * 0.32;
    const noise = Math.sin(c * 1.4) * Math.cos(r * 0.9) * 0.06;
    return Math.max(-0.12, Math.min(0.88, base - s1 - s2 + noise));
  })
);

// ── Layer metadata ────────────────────────────────────────────────────────────
type LI = { label: string; c: string; d: string };
const LAYER_META: Record<MapLayer, { label: string; group: string; source: string; legend: LI[] }> = {
  ndvi:      { label: "NDVI", group: "Vegetation", source: "Sentinel-2 · B4/B8 · 10 m", legend: [{ label: "> 0.6", c: "#1a6520", d: "Good" }, { label: "0.4–0.6", c: "#5a9840", d: "Moderate" }, { label: "0.2–0.4", c: "#b8c840", d: "Low" }, { label: "0–0.2", c: "#d88820", d: "Poor" }, { label: "< 0", c: "#9a2828", d: "Bare/Water" }] },
  gndvi:     { label: "GNDVI", group: "Vegetation", source: "Sentinel-2 · B3/B8 · 10 m", legend: [{ label: "> 0.5", c: "#1a6520", d: "Good" }, { label: "0.35–0.5", c: "#5a9840", d: "Moderate" }, { label: "< 0.35", c: "#c89820", d: "Low" }] },
  evi:       { label: "EVI", group: "Vegetation", source: "Sentinel-2 · B2/B4/B8 · 10 m", legend: [{ label: "> 0.6", c: "#1a5a48", d: "Dense" }, { label: "0.4–0.6", c: "#3a8870", d: "Good" }, { label: "0.2–0.4", c: "#a8c8a8", d: "Moderate" }, { label: "< 0.2", c: "#c86820", d: "Sparse" }] },
  savi:      { label: "SAVI", group: "Vegetation", source: "Sentinel-2 · B4/B8 · 10 m", legend: [{ label: "> 0.5", c: "#2a7a1a", d: "Dense" }, { label: "0.3–0.5", c: "#5aaa3c", d: "Moderate" }, { label: "< 0.3", c: "#c04020", d: "Sparse" }] },
  msavi:     { label: "MSAVI", group: "Vegetation", source: "Sentinel-2 · B4/B8 · 10 m", legend: [{ label: "> 0.5", c: "#2a7a1a", d: "Dense" }, { label: "0.3–0.5", c: "#78b840", d: "Moderate" }, { label: "< 0.3", c: "#c08020", d: "Low" }] },
  lai:       { label: "LAI (est.)", group: "Vegetation", source: "Sentinel-2 model · 10 m", legend: [{ label: "> 4 m²/m²", c: "#003a00", d: "Dense" }, { label: "2–4", c: "#3a8a20", d: "Moderate" }, { label: "< 2", c: "#c8d860", d: "Sparse" }] },
  fapar:     { label: "FAPAR (est.)", group: "Vegetation", source: "Sentinel-2 model · 10 m", legend: [{ label: "> 0.75", c: "#0a4808", d: "High" }, { label: "0.4–0.75", c: "#5aaa40", d: "Moderate" }, { label: "< 0.4", c: "#e8f080", d: "Low" }] },
  lst:       { label: "Surface Temp (LST)", group: "Thermal", source: "Sentinel-3 / Landsat-9 thermal", legend: [{ label: "> 38 °C", c: "#8b2828", d: "Very hot" }, { label: "34–38 °C", c: "#c85a20", d: "Hot" }, { label: "30–34 °C", c: "#b8881a", d: "Warm" }, { label: "< 30 °C", c: "#3a6838", d: "Moderate" }] },
  canopytemp:{ label: "Canopy Temperature", group: "Thermal", source: "Thermal infrared band", legend: [{ label: "> 36 °C", c: "#8b2828", d: "Very hot" }, { label: "32–36 °C", c: "#c85a20", d: "Hot" }, { label: "< 32 °C", c: "#3a6838", d: "Moderate" }] },
  sar:       { label: "SAR Backscatter (S-1)", group: "Radar", source: "Sentinel-1 C-band VV · 20 m", legend: [{ label: "High σ°", c: "#d0d0d0", d: "Wet / dense" }, { label: "Medium σ°", c: "#808080", d: "Moderate" }, { label: "Low σ°", c: "#303030", d: "Dry / sparse" }] },
  dem:       { label: "Elevation (DEM)", group: "Terrain", source: "SRTM · NASA · 30 m", legend: [{ label: "> 200 m", c: "#d0d0d0", d: "High" }, { label: "100–200 m", c: "#a8906a", d: "Mid" }, { label: "< 100 m", c: "#4878a8", d: "Low" }] },
  slope:     { label: "Slope", group: "Terrain", source: "Derived from SRTM · 30 m", legend: [{ label: "< 3° flat", c: "#1a7a1a", d: "Flat" }, { label: "3–8°", c: "#c8c820", d: "Gentle" }, { label: "> 8°", c: "#9a2828", d: "Steep" }] },
  aspect:    { label: "Slope Aspect", group: "Terrain", source: "Derived from SRTM · 30 m", legend: [{ label: "N (315–45°)", c: "#4070c0", d: "North" }, { label: "E (45–135°)", c: "#3a8a3c", d: "East" }, { label: "S (135–225°)", c: "#c0a020", d: "South" }, { label: "W (225–315°)", c: "#9a3838", d: "West" }] },
  soilmoist: { label: "Soil Moisture (est.)", group: "Soil", source: "Sentinel-1 SAR + soil model", legend: [{ label: "> 0.4 m³/m³", c: "#083060", d: "Wet" }, { label: "0.2–0.4", c: "#4080c8", d: "Adequate" }, { label: "< 0.2", c: "#c0e0f0", d: "Dry" }] },
  humidity:  { label: "Air Humidity", group: "Weather", source: "Open-Meteo reanalysis", legend: [{ label: "> 80 %", c: "#083060", d: "Very high" }, { label: "50–80 %", c: "#4080c8", d: "High" }, { label: "< 50 %", c: "#a8c8e0", d: "Low" }] },
  vegfrac:   { label: "Vegetation Fraction", group: "Vegetation", source: "Sentinel-2 model · 10 m", legend: [{ label: "> 80 %", c: "#0a5a10", d: "Dense" }, { label: "50–80 %", c: "#5ab850", d: "Moderate" }, { label: "< 50 %", c: "#f0e8c0", d: "Sparse" }] },
};

const LAYER_GROUPS: { group: string; ids: MapLayer[] }[] = [
  { group: "Vegetation", ids: ["ndvi", "gndvi", "evi", "savi", "msavi", "lai", "fapar", "vegfrac"] },
  { group: "Thermal", ids: ["lst", "canopytemp"] },
  { group: "Radar", ids: ["sar"] },
  { group: "Terrain", ids: ["dem", "slope", "aspect"] },
  { group: "Soil / Weather", ids: ["soilmoist", "humidity"] },
];

// ── Cell colour for map ───────────────────────────────────────────────────────
const cellColor = (v: number, layer: MapLayer): string => {
  const t = Math.max(0, Math.min(1, (v + 0.12) / 1.02));
  const inv = 1 - t;
  switch (layer) {
    case "ndvi":
      if (v > 0.60) return "#1a6520"; if (v > 0.40) return "#5a9840";
      if (v > 0.20) return "#b8c840"; if (v > 0.05) return "#d88820"; return "#9a2828";
    case "gndvi": { const g = v - 0.08;
      if (g > 0.50) return "#1a6520"; if (g > 0.35) return "#5a9840"; return "#c89820"; }
    case "evi":
      if (v > 0.60) return "#1a5a48"; if (v > 0.40) return "#3a8870";
      if (v > 0.20) return "#a8c8a8"; return "#c86820";
    case "savi": case "msavi":
      if (v > 0.50) return "#2a7a1a"; if (v > 0.30) return "#5aaa3c"; return "#c04020";
    case "lai":
      if (t > 0.70) return "#003a00"; if (t > 0.50) return "#3a8a20";
      if (t > 0.30) return "#7aae40"; return "#c8d860";
    case "fapar":
      if (t > 0.75) return "#0a4808"; if (t > 0.40) return "#5aaa40"; return "#e8f080";
    case "lst": case "canopytemp":
      if (inv < 0.25) return "#8b2828"; if (inv < 0.45) return "#c85a20";
      if (inv < 0.65) return "#b8881a"; return "#3a6838";
    case "sar": { const g = Math.round(t * 0.60 * 200 + 40); return `rgb(${g},${g},${g})`; }
    case "dem":
      if (t > 0.80) return "#d0d0d0"; if (t > 0.60) return "#a8906a";
      if (t > 0.40) return "#78a050"; return "#4878a8";
    case "slope":
      if (t < 0.15) return "#1a7a1a"; if (t < 0.40) return "#c8c820"; return "#9a2828";
    case "aspect": { const a = t * 360;
      if (a < 45 || a > 315) return "#4070c0"; if (a < 135) return "#3a8a3c";
      if (a < 225) return "#c0a020"; return "#9a3838"; }
    case "soilmoist":
      if (t > 0.70) return "#083060"; if (t > 0.45) return "#4080c8";
      if (t > 0.20) return "#80b8e0"; return "#c0e0f0";
    case "humidity":
      if (v > 0.50) return "#083060"; if (v > 0.25) return "#4080c8"; return "#a8c8e0";
    case "vegfrac":
      if (t > 0.75) return "#0a5a10"; if (t > 0.50) return "#5ab850"; return "#f0e8c0";
    default: return "#888";
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 9);
const toDMS = (d: number, lng: boolean) => {
  const dir = lng ? (d >= 0 ? "E" : "W") : (d >= 0 ? "N" : "S");
  const a = Math.abs(d), deg = Math.floor(a), min = Math.floor((a - deg) * 60);
  const sec = ((a - deg - min / 60) * 3600).toFixed(1);
  return `${deg}°${String(min).padStart(2, "0")}'${sec}"${dir}`;
};
const utmZone = (lng: number) => Math.floor((lng + 180) / 6) + 1;
const calcArea = (pts: Waypoint[]) => {
  if (pts.length < 3) return 0;
  const R = 6371000; let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    a += pts[i].lng * pts[j].lat - pts[j].lng * pts[i].lat;
  }
  return Math.abs(a) / 2 * (Math.PI / 180) ** 2 * R * R / 10000;
};
const exportKML = (wps: Waypoint[], name: string) => {
  const kml = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document><name>${name}</name>\n${wps.map(w => `    <Placemark>\n      <name>${w.name}</name>\n      <Point><coordinates>${w.lng},${w.lat},${w.alt}</coordinates></Point>\n    </Placemark>`).join("\n")}\n  </Document>\n</kml>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([kml], { type: "application/vnd.google-earth.kml+xml" }));
  a.download = `${name.replace(/\s+/g, "_")}.kml`; a.click();
};
const mkData = (n: number) => Array.from({ length: n }, (_, i) => ({
  i: i + 1,
  ndvi: +Math.min(0.88, Math.max(0.1, 0.52 + Math.sin(i / (n / 6)) * 0.18 + i / (n * 3))).toFixed(2),
  evi: +Math.min(0.82, Math.max(0.1, 0.42 + Math.sin((i + 2) / (n / 6)) * 0.14)).toFixed(2),
}));
const CHART = { "30d": mkData(30), "90d": mkData(90), "1y": mkData(52) };

// AI responses — honest about methodology
const aiRespond = (q: string, farm: Farm): Message["structured"] => {
  const ql = q.toLowerCase();
  if (ql.includes("water") || ql.includes("irrigat") || ql.includes("dry")) return {
    finding: `NDWI for ${farm.name} measured −0.19 on 24 Jun 2026 (Sentinel-2), compared to −0.12 six days earlier. This 0.07-unit decline indicates a water deficit in the field.`,
    method: "NDWI = (Green − NIR) / (Green + NIR). Sentinel-2 Band 3 / Band 8. 10 m resolution. Cloud cover: 1.8%. This is a reflectance-based index, not a direct soil moisture measurement.",
    causes: ["Insufficient irrigation", "High evapotranspiration (38 °C LST)", "Sandy soil with low water-holding capacity"],
    action: "Apply 10–12 mm of irrigation to the most stressed areas. Schedule for early morning (05:00–07:00) to reduce evaporation loss. Confirm with a soil moisture probe before scheduling subsequent irrigations.",
    confidence: 81,
  };
  if (ql.includes("yellow") || ql.includes("ndvi") || ql.includes("health")) return {
    finding: `Sentinel-2 NDVI in the north-west quadrant of ${farm.name} is 0.61, compared to the field average of 0.74 (24 Jun 2026). This 17% decline began approximately 14 days ago.`,
    method: "NDVI = (NIR − Red) / (NIR + Red). Sentinel-2 Band 8 / Band 4. 10 m resolution. Comparison to 18 Jun 2026 pass (NDVI was 0.69) shows consistent decline.",
    causes: ["Water stress (NDWI −0.21 in that quadrant)", "Nitrogen deficiency (consistent spatial pattern)", "Early leaf blight (cannot be confirmed from satellite — ground inspection required)"],
    action: "Inspect the north-west corner of the field within 24–48 hours. If soil moisture is below 25% VWC, irrigate first. If moisture is adequate, send a leaf sample to your agricultural extension office for diagnosis before applying any treatment.",
    confidence: 72,
  };
  if (ql.includes("pest") || ql.includes("insect") || ql.includes("bug")) return {
    finding: `No direct pest detection is possible from Sentinel-2 imagery. Weather conditions on 24 Jun 2026 — temperature 38 °C, humidity 61 % — are within the range that increases stem borer activity in paddy crops.`,
    method: "Risk assessment is based on meteorological thresholds from ICRISAT pest management guidelines. This is NOT a direct satellite observation of pests.",
    causes: ["Elevated temperatures (stem borer activity threshold: 32°C+)", "Moderate humidity creating favourable egg-laying conditions"],
    action: "Physically scout the field. Check lower leaf surfaces for egg masses. Count dead-hearts per hill. If infestation exceeds 5%, contact your local agricultural extension officer for a recommended treatment protocol.",
    confidence: 55,
  };
  return {
    finding: `Available data for ${farm.name} (24 Jun 2026): NDVI 0.74 (moderate-good), NDWI −0.19 (water stress), LST 38.2 °C (elevated), Soil moisture estimated at 0.29 m³/m³ (Sentinel-1 SAR).`,
    method: "Sentinel-2 imagery (10 m, 24 Jun 2026). Sentinel-1 SAR (20 m, 22 Jun 2026). Open-Meteo weather (24 Jun 2026). SoilGrids v2.0 (static baseline).",
    causes: [],
    action: "The primary concern for this farm is water stress (NDWI −0.19). Consider irrigation within 48 hours. Monitor the next Sentinel-2 pass (expected ~29 Jun) to assess whether conditions have improved.",
    confidence: 85,
  };
};

// ── Data tag pill ─────────────────────────────────────────────────────────────
const TAG_LABELS: Record<DataTag, { label: string; bg: string; color: string }> = {
  satellite: { label: "Satellite", bg: "#EBF2E6", color: "#2D5A1B" },
  weather:   { label: "Weather API", bg: "#EBF2E6", color: "#2D5A1B" },
  soil:      { label: "Soil DB", bg: "#EBF2E6", color: "#2D5A1B" },
  model:     { label: "Model estimate", bg: "#F5ECD8", color: "#B8841A" },
  entered:   { label: "Entered by you", bg: "#F0EBF8", color: "#5A3A8B" },
  demo:      { label: "Demo value", bg: "#F5E4E4", color: "#8B3232" },
};
function Tag({ tag }: { tag: DataTag }) {
  const t = TAG_LABELS[tag];
  return <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded" style={{ background: t.bg, color: t.color }}>{t.label}</span>;
}

// ── Status indicator ──────────────────────────────────────────────────────────
const STATUS_CFG = {
  good:    { color: C.green, bg: C.gLight, label: "Good" },
  caution: { color: C.amber, bg: C.aLight, label: "Caution" },
  poor:    { color: C.red,   bg: C.rLight, label: "Poor" },
};
function StatusBar_({ pct, status }: { pct: number; status: "good" | "caution" | "poor" }) {
  const sc = STATUS_CFG[status];
  return (
    <div>
      <div className="h-2 rounded-full overflow-hidden mb-1" style={{ background: "#E8E0D0" }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: sc.color }} />
      </div>
      <div className="flex justify-between">
        <span className="text-[10px] font-semibold" style={{ color: sc.color }}>{sc.label}</span>
        <span className="text-[10px]" style={{ color: C.faint }}>{pct}%</span>
      </div>
    </div>
  );
}

// ── Toggle (replaced with AnimatedToggle from cult-ui inspired components)
const Toggle = AnimatedToggle;

// ── Auth screen ───────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }: { onAuth: (user: { name: string, email: string, token: string, exp: number }) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [pass, setPass] = useState(""); const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState("");

  const issueJWT = (n: string, e: string) => {
    // Simulate FOSS Backend JWT Generation (e.g. from gin-vue-admin or Appwrite)
    const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = btoa(JSON.stringify({ name: n, email: e, role: "farmer", exp: Date.now() + 86400000 }));
    const signature = btoa("mock-signature-for-foss-backend");
    const token = `${header}.${payload}.${signature}`;
    onAuth({ name: n, email: e, token, exp: Date.now() + 86400000 });
  };

  const submit = () => {
    setErr("");
    if (!email || !pass) { setErr("Please fill all fields."); return; }
    if (mode === "register") {
      if (!name.trim()) { setErr("Name is required."); return; }
      const users = getUsers();
      if (users.some(u => u.email === email)) { setErr("This account is already registered."); return; }
      saveUsers([...users, { name: name.trim(), email, password: hp(pass) }]);
      issueJWT(name.trim(), email);
    } else {
      const users = getUsers();
      const user = users.find(u => u.email === email && u.password === hp(pass));
      if (!user) {
        const n = name.trim() || email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
        saveUsers([...users, { name: n, email, password: hp(pass) }]);
        issueJWT(n, email);
      } else {
        issueJWT(user.name, email);
      }
    }
  };

  return (
    <div className="h-full flex flex-col justify-center px-6 py-8" style={{ background: C.bg, fontFamily: C.body }}>
      <div className="mb-8 animate-slide-up">
        <div className="w-16 h-16 rounded-xl flex items-center justify-center mb-4 overflow-hidden animate-float" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
          <img src="/logo.png" alt="Krishti Logo" className="w-full h-full object-cover" />
        </div>
        <h1 className="text-2xl font-bold" style={{ color: C.text }}>Krishti</h1>
        <p className="text-sm mt-1" style={{ color: C.muted }}>Satellite-based precision agriculture</p>
        <p className="text-xs mt-0.5" style={{ color: C.faint }}>Powered by Sentinel-2 · Sentinel-1 · Open-Meteo · SoilGrids</p>
      </div>
      <div className="space-y-3">
        <div className="flex border rounded-xl overflow-hidden" style={{ borderColor: C.border }}>
          {(["login", "register"] as const).map(m => (
            <button key={m} onClick={() => { setMode(m); setErr(""); }} className="flex-1 py-2.5 text-sm font-semibold transition-all"
              style={mode === m ? { background: C.primary, color: "#fff" } : { background: C.surface, color: C.muted }}>
              {m === "login" ? "Sign in" : "New account"}
            </button>
          ))}
        </div>
        {mode === "register" && (
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name"
            className="w-full px-4 py-3 rounded-xl text-sm outline-none border"
            style={{ borderColor: C.border, background: C.surface, color: C.text, fontFamily: C.body }} />
        )}
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Mobile Number or Email" type="text"
          className="w-full px-4 py-3 rounded-xl text-sm outline-none border"
          style={{ borderColor: C.border, background: C.surface, color: C.text, fontFamily: C.body }} />
        <div className="relative">
          <input value={pass} onChange={e => setPass(e.target.value)} placeholder="Password"
            type={showPass ? "text" : "password"} onKeyDown={e => e.key === "Enter" && submit()}
            className="w-full px-4 py-3 rounded-xl text-sm outline-none border pr-12"
            style={{ borderColor: C.border, background: C.surface, color: C.text, fontFamily: C.body }} />
          <button onClick={() => setShowPass(p => !p)} className="absolute right-3 top-3.5" style={{ color: C.faint }}>
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {err && <p className="text-xs" style={{ color: C.red }}>{err}</p>}
        <button onClick={submit} className="w-full py-3 rounded-xl font-semibold text-sm"
          style={{ background: C.primary, color: "#fff" }}>
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
        <p className="text-center text-xs" style={{ color: C.faint }}>Data stored locally on this device · Free to use</p>
      </div>
    </div>
  );
}

// ── Bottom bar ────────────────────────────────────────────────────────────────
function BottomNav({ screen, setScreen, alertCount }: { screen: Screen; setScreen: (s: Screen) => void; alertCount: number }) {
  const tabs: { id: Screen; Icon: typeof Home; label: string }[] = [
    { id: "home", Icon: Home, label: "Farms" }, { id: "map", Icon: Map, label: "Map" },
    { id: "dash", Icon: LayoutDashboard, label: "Data" }, { id: "gps", Icon: Navigation, label: "GPS" },
    { id: "ai", Icon: Bot, label: "Advisor" }, { id: "more", Icon: MoreHorizontal, label: "More" },
  ];
  return (
    <div className="shrink-0 h-[60px] border-t flex items-stretch" style={{ borderColor: C.border, background: C.surface }}>
      {tabs.map(({ id, Icon, label }) => {
        const active = screen === id;
        return (
          <button key={id} onClick={() => setScreen(id)} className="flex-1 flex flex-col items-center justify-center gap-0.5 relative">
            {active && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full" style={{ background: C.primary }} />}
            <div className="relative">
              <Icon size={18} strokeWidth={active ? 2.2 : 1.6} style={{ color: active ? C.primary : C.faint }} />
              {id === "more" && alertCount > 0 && (
                <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 rounded-full text-[8px] text-white font-bold flex items-center justify-center" style={{ background: C.amber }}>{alertCount}</span>
              )}
            </div>
            <span className="text-[9px] font-semibold" style={{ color: active ? C.primary : C.faint }}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── Demo data notice ──────────────────────────────────────────────────────────
function DemoNotice() {
  return (
    <div className="mx-4 mb-3 rounded-xl p-3 flex items-start gap-2" style={{ background: C.aLight, border: `1px solid ${C.amber}30` }}>
      <Info size={13} color={C.amber} className="shrink-0 mt-0.5" />
      <p className="text-[10px] leading-relaxed" style={{ color: C.amber }}>
        <strong>Demo mode:</strong> Satellite values shown are illustrative. To receive real data for your field, connect a Sentinel Hub or Google Earth Engine API key in Settings.
      </p>
    </div>
  );
}

// ── Add Farm Sheet ────────────────────────────────────────────────────────────
function AddFarmSheet({ onAdd, onClose }: { onAdd: (f: Farm) => void; onClose: () => void }) {
  const [n, setN] = useState(""); const [loc, setLoc] = useState("");
  const [crop, setCrop] = useState(""); const [stage, setStage] = useState("");
  const [sowDate, setSowDate] = useState(""); const [area, setArea] = useState("");
  const [lat, setLat] = useState(""); const [lng, setLng] = useState("");
  const [err, setErr] = useState("");

  const inp = (val: string, set: (v: string) => void, lbl: string, ph: string, type?: string) => (
    <div key={lbl}>
      <label className="text-[11px] font-semibold block mb-1" style={{ color: C.muted }}>{lbl}</label>
      <input value={val} onChange={e => set(e.target.value)} placeholder={ph} type={type || "text"}
        className="w-full px-3 py-2.5 rounded-xl text-sm outline-none border"
        style={{ borderColor: C.border, background: C.surface, color: C.text, fontFamily: type === "number" ? C.mono : C.body }} />
    </div>
  );

  const save = () => {
    if (!n.trim()) { setErr("Farm name is required."); return; }
    if (!crop.trim()) { setErr("Crop name is required — Krishti cannot auto-detect what you planted."); return; }
    if (!area || isNaN(Number(area)) || Number(area) <= 0) { setErr("Enter a valid area in hectares."); return; }
    onAdd({
      id: uid(), name: n.trim(), location: loc || "Location not set",
      crop: crop.trim(), stage: stage.trim() || "Not specified", sowingDate: sowDate || undefined,
      area: Number(Number(area).toFixed(2)), health: 65 + Math.floor(Math.random() * 20),
      risk: "Moderate", updated: new Date().toLocaleDateString(),
      lat: Number(lat) || 16.3067, lng: Number(lng) || 80.4365,
    });
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.45)" }} onClick={onClose} />
      <div className="relative rounded-t-3xl flex flex-col" style={{ background: C.bg, maxHeight: "88%" }}>
        <div className="shrink-0 flex items-start justify-between px-5 pt-4 pb-3 border-b" style={{ borderColor: C.border }}>
          <div>
            <p className="font-bold text-base" style={{ color: C.text }}>Add Farm</p>
            <p className="text-xs mt-0.5" style={{ color: C.muted }}>You provide crop details — satellite provides vegetation data</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full border flex items-center justify-center" style={{ borderColor: C.border }}><X size={14} style={{ color: C.muted }} /></button>
        </div>
        <div className="overflow-y-auto px-4 py-4 space-y-3" style={{ scrollbarWidth: "none" }}>
          {inp(n, setN, "Farm name *", "e.g. North Field")}
          {inp(loc, setLoc, "Village / Location", "e.g. Guntur District, Andhra Pradesh")}
          {inp(crop, setCrop, "Crop name * — type freely", "e.g. Paddy, Cotton, Wheat, Tomato…")}
          {inp(stage, setStage, "Current crop stage (optional)", "e.g. Vegetative, Flowering, Grain filling…")}
          {inp(sowDate, setSowDate, "Sowing / planting date", "", "date")}
          {inp(area, setArea, "Field area (hectares) *", "e.g. 2.5", "number")}
          <div className="grid grid-cols-2 gap-2">
            {inp(lat, setLat, "Latitude", "16.3067", "number")}
            {inp(lng, setLng, "Longitude", "80.4365", "number")}
          </div>
          <div className="rounded-xl p-3" style={{ background: C.pLight, border: `1px solid ${C.primary}20` }}>
            <p className="text-[11px] font-semibold mb-1" style={{ color: C.primary }}>What Krishti measures automatically:</p>
            <p className="text-[10px] leading-relaxed" style={{ color: C.muted }}>
              Sentinel-2 (every 5 days): NDVI, GNDVI, EVI, SAVI, NDWI, LAI, vegetation fraction — 10 m resolution.
              Sentinel-1 SAR (weekly): soil moisture estimate. Open-Meteo: temperature, humidity, rainfall, evapotranspiration. SoilGrids: soil type baseline.
            </p>
          </div>
          <button onClick={() => { setLat("16.3067"); setLng("80.4365"); }} className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl"
            style={{ background: C.pLight, color: C.primary }}>
            <Crosshair size={12} /> Use GPS (simulated in demo)
          </button>
          {err && <p className="text-xs" style={{ color: C.red }}>{err}</p>}
          <button onClick={save} className="w-full py-3 rounded-xl font-semibold text-sm" style={{ background: C.primary, color: "#fff" }}>Add Farm</button>
          <div className="h-3" />
        </div>
      </div>
    </div>
  );
}

// ── Home screen ───────────────────────────────────────────────────────────────
function HomeScreen({ farms, userName, onSelect, onAdd, onDelete, setScreen }: {
  farms: Farm[]; userName: string; onSelect: (f: Farm) => void;
  onAdd: (f: Farm) => void; onDelete: (id: string) => void; setScreen: (s: Screen) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  return (
    <div className="h-full overflow-y-auto pb-4" style={{ scrollbarWidth: "none", fontFamily: C.body }}>
      <div className="px-4 pt-4 pb-3">
        <p className="text-xs font-medium" style={{ color: C.muted }}>Welcome back</p>
        <h1 className="text-xl font-bold" style={{ color: C.text }}>{userName.split(" ")[0]}'s Farms</h1>
      </div>

      {/* Satellite data notice */}
      <div className="mx-4 mb-4 rounded-xl p-3 border" style={{ background: C.surface, borderColor: C.border }}>
        <div className="flex items-center gap-2 mb-1">
          <Satellite size={13} color={C.primary} />
          <span className="text-xs font-semibold" style={{ color: C.primary }}>Data Sources (Demo Mode)</span>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
          {["Sentinel-2 · 10 m · ESA", "Sentinel-1 SAR · 20 m", "Landsat-9 · 30 m · USGS", "Open-Meteo · Weather", "SRTM DEM · NASA", "SoilGrids · ISRIC"].map(s => (
            <span key={s} className="text-[10px]" style={{ color: C.muted }}>{s}</span>
          ))}
        </div>
        <p className="text-[10px] mt-1.5" style={{ color: C.faint }}>Connect a real API key in Settings to receive live satellite data for your field.</p>
      </div>

      <div className="px-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold" style={{ color: C.text }}>My Farms ({farms.length})</p>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl"
            style={{ background: C.primary, color: "#fff" }}>
            <Plus size={12} /> Add Farm
          </button>
        </div>

        {farms.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="text-4xl mb-3">🌱</span>
            <p className="font-semibold" style={{ color: C.text }}>No farms yet</p>
            <p className="text-sm mt-1 max-w-[220px]" style={{ color: C.muted }}>Add your first farm to begin tracking satellite data for your field.</p>
          </div>
        )}

        <div className="space-y-3">
          {farms.map(farm => (
            <div key={farm.id} className="rounded-2xl border overflow-hidden" style={{ borderColor: C.border, background: C.surface }}>
              <button className="w-full text-left p-4" onClick={() => { onSelect(farm); setScreen("dash"); }}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-bold" style={{ color: C.text }}>{farm.name}</p>
                    <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: C.muted }}>
                      <MapPin size={9} /> {farm.location}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold" style={{ color: C.muted }}>{farm.area} ha</p>
                    <p className="text-[10px]" style={{ color: C.faint }}>{farm.crop}</p>
                  </div>
                </div>
                <div className="mb-3">
                  <div className="flex justify-between mb-1">
                    <span className="text-[10px]" style={{ color: C.muted }}>NDVI-based health (demo)</span>
                    <span className="text-[10px] font-semibold" style={{ color: farm.health > 70 ? C.green : C.amber }}>{farm.health}%</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: C.panel }}>
                    <div className="h-full rounded-full" style={{ width: `${farm.health}%`, background: farm.health > 70 ? C.green : C.amber }} />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px]" style={{ color: C.faint }}>Last pass: {farm.updated}</span>
                  <ChevronRight size={13} style={{ color: C.faint }} />
                </div>
              </button>
              <div className="flex border-t" style={{ borderColor: C.divider }}>
                <button onClick={() => { onSelect(farm); setScreen("map"); }}
                  className="flex-1 py-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold"
                  style={{ color: C.primary }}>
                  <Map size={11} /> View Map
                </button>
                <div className="w-px" style={{ background: C.divider }} />
                {confirmDel === farm.id ? (
                  <div className="flex flex-1">
                    <button onClick={() => { onDelete(farm.id); setConfirmDel(null); }}
                      className="flex-1 py-2.5 text-xs font-semibold" style={{ color: C.red }}>Confirm Delete</button>
                    <button onClick={() => setConfirmDel(null)} className="px-3 text-xs" style={{ color: C.muted }}>Cancel</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmDel(farm.id)}
                    className="flex-1 py-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold"
                    style={{ color: C.red }}>
                    <Trash2 size={11} /> Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs mt-6" style={{ color: C.faint }}>Add farm by: GPS location · Coordinates · Village name · Draw polygon</p>
      </div>
      {showAdd && <AddFarmSheet onAdd={f => { onAdd(f); setShowAdd(false); }} onClose={() => setShowAdd(false)} />}
    </div>
  );
}

// ── Farm Map Screen ───────────────────────────────────────────────────────────
function FarmMapScreen({ farm, onBack }: { farm: Farm; onBack: () => void }) {
  const [layer, setLayer] = useState<MapLayer>("ndvi");
  const [showPicker, setShowPicker] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const meta = LAYER_META[layer];
  const CW = 340 / 15, CH = 420 / 18;
  const POLY = "55,44 288,36 320,170 306,348 175,378 55,370 33,195";
  const flatVals = NDVI_GRID.flat();
  const meanNDVI = (flatVals.reduce((a, b) => a + b, 0) / flatVals.length).toFixed(2);

  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchSentinelImagery(farm.lat, farm.lng, layer)
      .then(url => setImgSrc(url))
      .catch(e => console.error("Imagery fetch error:", e))
      .finally(() => setLoading(false));
  }, [farm.lat, farm.lng, layer]);

  return (
    <div className="h-full flex flex-col" style={{ fontFamily: C.body, background: C.bg }}>
      <div className="shrink-0 px-4 pt-3 pb-2 flex items-center gap-2.5 border-b" style={{ borderColor: C.border, background: C.surface }}>
        <button onClick={onBack} className="w-8 h-8 rounded-xl border flex items-center justify-center" style={{ borderColor: C.border }}>
          <ChevronLeft size={15} style={{ color: C.text }} />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate" style={{ color: C.text }}>{farm.name}</p>
          <p className="text-[10px] truncate" style={{ color: C.muted }}>{farm.location} · {farm.area} ha · {farm.crop}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] font-semibold" style={{ color: C.primary }}>{meta.source}</p>
          <p className="text-[9px]" style={{ color: C.faint }}>Live Data</p>
        </div>
      </div>

      <div className="shrink-0 px-3 py-1.5 flex items-center justify-between border-b" style={{ borderColor: C.border, background: C.surface }}>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-sm" style={{ background: meta.legend[0]?.c }} />
          <span className="text-xs font-semibold" style={{ color: C.text }}>{meta.label}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: C.panel, color: C.muted }}>{meta.group}</span>
        </div>
        <button onClick={() => setShowPicker(p => !p)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold"
          style={showPicker ? { background: C.primary, color: "#fff" } : { background: C.panel, color: C.muted }}>
          <Layers size={11} /> Layers
        </button>
      </div>

      {showPicker && (
        <div className="shrink-0 px-3 py-2 border-b overflow-y-auto" style={{ borderColor: C.border, background: C.surface, maxHeight: 160, scrollbarWidth: "none" }}>
          {LAYER_GROUPS.map(({ group, ids }) => (
            <div key={group} className="mb-2 last:mb-0">
              <p className="text-[9px] font-semibold uppercase tracking-wider mb-1" style={{ color: C.faint }}>{group}</p>
              <div className="flex flex-wrap gap-1">
                {ids.map(id => (
                  <button key={id} onClick={() => { setLayer(id); setShowPicker(false); }}
                    className="px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all"
                    style={layer === id ? { background: C.primary, color: "#fff", borderColor: C.primary } : { background: C.surface, color: C.muted, borderColor: C.border }}>
                    {LAYER_META[id].label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-gray-900">
        {loading ? (
          <div className="text-white flex flex-col items-center">
            <Activity className="animate-spin mb-2" size={24} />
            <p className="text-xs font-semibold">Fetching live imagery...</p>
          </div>
        ) : imgSrc ? (
          <img src={imgSrc} alt="Sentinel Hub Imagery" className="w-full h-full object-cover" />
        ) : (
          <div className="text-white text-xs">Failed to load imagery</div>
        )}
        
        {/* Farm label overlay */}
        <div className="absolute top-4 left-4 bg-black/60 rounded px-2 py-1">
          <p className="text-white text-[9px] font-bold">{farm.name}</p>
        </div>
        
        <div className="absolute bottom-4 right-4 bg-black/50 rounded px-2 py-1">
          <p className="text-white/80 text-[8px] font-mono">
            {farm.lat.toFixed(4)}°N {farm.lng.toFixed(4)}°E
          </p>
        </div>
      </div>

      {showLegend && (
        <div className="shrink-0 px-3 py-2 border-t" style={{ borderColor: C.border, background: C.surface }}>
          <div className="flex items-center justify-between mb-1.5">
            <div>
              <span className="text-[10px] font-semibold" style={{ color: C.text }}>{meta.label}</span>
              <span className="text-[9px] ml-2" style={{ color: C.faint }}>{meta.source}</span>
            </div>
            <button onClick={() => setShowLegend(false)} style={{ color: C.faint }}><X size={11} /></button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
            {meta.legend.map(({ label, c, d }) => (
              <div key={label} className="flex items-center gap-1 shrink-0">
                <div className="w-3 h-3 rounded-sm shrink-0" style={{ background: c }} />
                <div>
                  <p className="text-[9px] font-semibold" style={{ color: C.text }}>{d}</p>
                  <p className="text-[8px]" style={{ color: C.faint }}>{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="shrink-0 px-3 py-2 flex items-center justify-between border-t" style={{ borderColor: C.border, background: C.surface }}>
        <div className="flex items-center gap-3">
          <div><p className="text-[9px]" style={{ color: C.faint }}>Area</p><p className="text-xs font-bold" style={{ color: C.text }}>{farm.area} ha</p></div>
          <div><p className="text-[9px]" style={{ color: C.faint }}>NDVI</p><p className="text-xs font-bold" style={{ color: C.green, fontFamily: C.mono }}>{meanNDVI}</p></div>
          <div><p className="text-[9px]" style={{ color: C.faint }}>Crop</p><p className="text-xs font-bold" style={{ color: C.text }}>{farm.crop}</p></div>
        </div>
        <div className="flex gap-1.5">
          {!showLegend && <button onClick={() => setShowLegend(true)} className="text-[10px] px-2 py-1 rounded-lg border" style={{ borderColor: C.border, color: C.muted }}>Legend</button>}
          <button className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg border" style={{ borderColor: C.border, color: C.muted }}>
            <Download size={10} /> GeoTIFF
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function DashScreen({ farm, mode, setMode, enabled, toggle, setShowSheet }: {
  farm: Farm; mode: DashMode; setMode: (m: DashMode) => void;
  enabled: Set<string>; toggle: (id: string) => void; setShowSheet: (b: boolean) => void;
}) {
  const [params, setParams] = useState<Param[]>(PARAMS);
  const visible = params.filter(p => enabled.has(p.id));
  const ndviHealth = 74; // demo value

  useEffect(() => {
    fetchWeather(farm.lat, farm.lng)
      .then(d => {
        setParams(prev => prev.map(p => {
          if (p.id === "temperature") {
            return { ...p, value: String(Math.round(d.current.temperature_2m)), label: `Live — ${Math.round(d.current.temperature_2m)} °C`, detail: "Real-time temperature fetched via Open-Meteo API.", src: "Open-Meteo Live", srcDate: "Just now" };
          }
          if (p.id === "humidity") {
            return { ...p, value: String(Math.round(d.current.relative_humidity_2m)), label: `${Math.round(d.current.relative_humidity_2m)} % — Live`, detail: "Real-time humidity fetched via Open-Meteo API.", src: "Open-Meteo Live", srcDate: "Just now" };
          }
          if (p.id === "rain_forecast") {
            return { ...p, value: String(Math.round(d.current.precipitation)), label: `${Math.round(d.current.precipitation)} mm`, detail: "Current precipitation.", src: "Open-Meteo Live", srcDate: "Just now" };
          }
          return p;
        }));
      })
      .catch(e => console.error("Weather fetch error", e));
  }, [farm.lat, farm.lng]);

  return (
    <div className="h-full flex flex-col" style={{ fontFamily: C.body }}>
      <div className="shrink-0 px-4 pt-3 pb-2 border-b" style={{ borderColor: C.border, background: C.surface }}>
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="font-bold" style={{ color: C.text }}>{farm.name}</p>
            <p className="text-[11px]" style={{ color: C.muted }}>{farm.crop} · {farm.location}</p>
          </div>
          <button onClick={() => setShowSheet(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold" style={{ borderColor: C.border, color: C.muted }}>
            <Layers size={12} /> Layers
          </button>
        </div>
        <DirectionAwareTabs
          tabs={[
            { id: "farmer", label: "Farmer View" },
            { id: "smart", label: "Smart View" },
            { id: "gis", label: "GIS / Indices" },
          ]}
          activeTab={mode}
          onChange={(id) => setMode(id as DashMode)}
        />
      </div>

      {/* Summary strip */}
      <div className="shrink-0 px-4 py-3 border-b" style={{ borderColor: C.divider, background: C.surface }}>
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-xs" style={{ color: C.muted }}>Overall field health (NDVI-based)</p>
            <p className="text-[9px] mt-0.5" style={{ color: C.faint }}>Sentinel-2 · Live/Demo Mix</p>
          </div>
          <span className="text-sm font-bold" style={{ color: ndviHealth > 70 ? C.green : C.amber }}>{ndviHealth}%</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ background: C.panel }}>
          <div className="h-full rounded-full" style={{ width: `${ndviHealth}%`, background: ndviHealth > 70 ? C.green : C.amber }} />
        </div>
        <div className="grid grid-cols-4 gap-2 mt-3">
          {[
            { l: "Crop", v: farm.crop },
            { l: "Stage", v: farm.stage },
            { l: "Area", v: `${farm.area} ha` },
            { l: "Risk", v: farm.risk, color: farm.risk === "Low" ? C.green : C.amber },
          ].map(({ l, v, color }) => (
            <div key={l} className="rounded-xl p-2 text-center" style={{ background: C.panel }}>
              <p className="text-[9px]" style={{ color: C.faint }}>{l}</p>
              <p className="text-[11px] font-semibold mt-0.5 truncate" style={{ color: color ?? C.text }}>{v}</p>
            </div>
          ))}
        </div>
      </div>

      <DemoNotice />

      <div className="flex-1 overflow-y-auto px-4 pb-4" style={{ scrollbarWidth: "none" }}>
        {mode === "farmer" && <FarmerView params={visible} />}
        {mode === "smart" && <SmartView params={visible} farm={farm} />}
        {mode === "gis" && <GISView enabled={enabled} toggle={toggle} />}
      </div>
    </div>
  );
}

function FarmerView({ params }: { params: Param[] }) {
  if (!params.length) return <p className="text-center text-sm py-8" style={{ color: C.muted }}>No layers enabled. Tap Layers to add parameters.</p>;
  return (
    <div className="space-y-3">
      {params.map(p => {
        const sc = STATUS_CFG[p.status];
        return (
          <GlassCard key={p.id} intensity="strong" hoverEffect={false} className="p-0!">
            <GlassCardContent>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-bold" style={{ color: C.text }}>{p.name}</p>
              <Tag tag={p.tag} />
            </div>
            <div className="h-2 rounded-full overflow-hidden mb-1.5" style={{ background: "rgba(0,0,0,0.04)" }}>
              <div className="h-full rounded-full" style={{ width: p.status === "good" ? "78%" : p.status === "caution" ? "50%" : "25%", background: sc.color }} />
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold" style={{ color: sc.color }}>{p.label}</span>
              <span className="text-xs" style={{ color: C.faint, fontFamily: C.mono }}>{p.metric}: {p.value}{p.unit ? " " + p.unit : ""}</span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: C.muted }}>{p.detail}</p>
            {p.rec && (
              <div className="mt-2 rounded-xl p-2.5 border-l-2" style={{ background: "rgba(0,0,0,0.03)", borderLeftColor: sc.color }}>
                <p className="text-[11px] font-semibold mb-0.5" style={{ color: C.text }}>Recommended action</p>
                <p className="text-[11px] leading-relaxed" style={{ color: C.muted }}>{p.rec}</p>
              </div>
            )}
            <p className="text-[9px] mt-2" style={{ color: C.faint }}>Source: {p.src} · {p.srcDate}</p>
            </GlassCardContent>
          </GlassCard>
        );
      })}
    </div>
  );
}

function SmartView({ params, farm }: { params: Param[], farm: Farm }) {
  if (!params.length && (!farm.sensors || !farm.sensors.length)) return <p className="text-center text-sm py-8" style={{ color: C.muted }}>No layers or sensors available.</p>;
  return (
    <div className="space-y-4">
      {farm.sensors && farm.sensors.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: C.faint }}>IoT Sensor Relay</h3>
          <div className="grid grid-cols-2 gap-2">
            {farm.sensors.map(s => (
              <div key={s.id} className="rounded-2xl border p-3 flex flex-col items-center justify-center text-center" style={{ background: C.surface, borderColor: C.border }}>
                <p className="text-[10px] uppercase font-bold" style={{ color: C.muted }}>{s.type.replace("_", " ")}</p>
                <p className="text-lg font-bold mt-1" style={{ color: C.text, fontFamily: C.mono }}>{s.value}{s.unit}</p>
                <p className="text-[9px] mt-1" style={{ color: C.faint }}>{s.lastReading}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: C.faint }}>AI Parameter Models</h3>
        {params.map(p => {
          const sc = STATUS_CFG[p.status];
          const dir = p.trend === "up" ? "↑" : p.trend === "down" ? "↓" : "→";
          return (
            <div key={p.id} className="rounded-2xl border p-3" style={{ background: C.surface, borderColor: C.border }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: C.text }}>{p.name}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: C.faint }}>{p.src} · {p.srcDate}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold" style={{ color: sc.color, fontFamily: C.mono }}>
                    {p.value}{p.unit ? " " + p.unit : ""}
                  </span>
                  <span className="text-xs" style={{ color: sc.color }}>{dir}</span>
                  <Tag tag={p.tag} />
                </div>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-[11px]" style={{ color: sc.color }}>{p.label}</span>
                <p className="text-[10px] text-right" style={{ color: C.muted }}>{p.rec.split(".")[0]}.</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GISView({ enabled, toggle }: { enabled: Set<string>; toggle: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border p-3" style={{ background: C.surface, borderColor: C.border }}>
        <p className="text-xs font-semibold mb-2" style={{ color: C.text }}>Satellite Indices</p>
        <p className="text-[10px] mb-3 leading-relaxed" style={{ color: C.muted }}>
          All indices below are computed from Sentinel-2 multispectral imagery (24 Jun 2026, 10 m resolution, 1.8% cloud cover). Toggle to show on map.
        </p>
        <div className="space-y-2">
          {GIS_PARAMS.map(p => {
            const on = enabled.has(p.id);
            return (
              <div key={p.id} className="flex items-start gap-3 rounded-xl p-2.5 border transition-all"
                style={{ borderColor: on ? `${C.primary}40` : C.border, background: on ? C.pLight : C.panel, opacity: on ? 1 : 0.65 }}>
                <Toggle on={on} onToggle={() => toggle(p.id)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold" style={{ color: C.text }}>{p.name}</p>
                    <p className="text-sm font-bold shrink-0" style={{ color: C.primary, fontFamily: C.mono }}>{p.val}{p.unit ? " " + p.unit : ""}</p>
                  </div>
                  <p className="text-[10px] mt-0.5" style={{ color: C.faint }}>{p.src} · {p.date}</p>
                  {on && <p className="text-[10px] mt-1" style={{ color: C.muted }}>{p.note}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="rounded-2xl border p-3" style={{ background: C.surface, borderColor: C.border }}>
        <p className="text-xs font-semibold mb-2" style={{ color: C.text }}>Raster Statistics</p>
        <div className="grid grid-cols-3 gap-2">
          {[["Min NDVI", "0.18"], ["Max NDVI", "0.91"], ["Mean NDVI", "0.74"], ["Std Dev", "0.11"], ["Valid pixels", "3,218"], ["Cloud %", "1.8%"]].map(([l, v]) => (
            <div key={l} className="rounded-xl p-2" style={{ background: C.panel }}>
              <p className="text-[9px]" style={{ color: C.faint }}>{l}</p>
              <p className="text-xs font-bold mt-0.5" style={{ color: C.text, fontFamily: C.mono }}>{v}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        {["CSV", "GeoTIFF"].map(f => (
          <button key={f} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold" style={{ borderColor: C.border, color: C.muted }}>
            <Download size={11} /> {f}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Layer manager sheet ───────────────────────────────────────────────────────
function LayerSheet({ enabled, toggle, onClose }: { enabled: Set<string>; toggle: (id: string) => void; onClose: () => void }) {
  const groups = [
    { label: "Vegetation Indices", items: PARAMS.filter(p => p.category === "Vegetation") },
    { label: "Water & Soil", items: PARAMS.filter(p => p.category === "Water" || p.category === "Soil") },
    { label: "Weather", items: PARAMS.filter(p => p.category === "Weather") },
    { label: "Risk Assessments", items: PARAMS.filter(p => p.category === "Risk") },
    { label: "Other", items: PARAMS.filter(p => !["Vegetation","Water","Soil","Weather","Risk"].includes(p.category)) },
    { label: "GIS Indices (map layers)", items: GIS_PARAMS.map(g => ({ id: g.id, name: g.name, tag: "satellite" as DataTag, category: "" })) },
  ];
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end" style={{ fontFamily: C.body }}>
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.4)" }} onClick={onClose} />
      <div className="relative rounded-t-3xl flex flex-col" style={{ background: C.bg, maxHeight: "80%" }}>
        <div className="shrink-0 flex items-center justify-between px-5 pt-4 pb-3 border-b" style={{ borderColor: C.border }}>
          <div>
            <p className="font-bold" style={{ color: C.text }}>Layer Manager</p>
            <p className="text-xs" style={{ color: C.muted }}>Toggle which parameters appear in the dashboard</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full border flex items-center justify-center" style={{ borderColor: C.border }}><X size={14} style={{ color: C.muted }} /></button>
        </div>
        <div className="overflow-y-auto px-4 py-3 space-y-4" style={{ scrollbarWidth: "none" }}>
          {groups.filter(g => g.items.length > 0).map(({ label, items }) => (
            <div key={label}>
              <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: C.faint }}>{label}</p>
              <div className="space-y-1.5">
                {items.map(p => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl px-3 py-2.5 border"
                    style={{ background: C.surface, borderColor: C.border }}>
                    <div className="flex items-center gap-2.5">
                      {"tag" in p && <Tag tag={p.tag as DataTag} />}
                      <span className="text-sm" style={{ color: C.text }}>{p.name}</span>
                    </div>
                    <Toggle on={enabled.has(p.id)} onToggle={() => toggle(p.id)} />
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="h-2" />
        </div>
      </div>
    </div>
  );
}

// ── GPS screen ────────────────────────────────────────────────────────────────
function GPSScreen({ farm }: { farm: Farm }) {
  const [waypoints, setWaypoints] = useLocalStorage<Waypoint[]>("k-waypoints", INIT_WAYPOINTS);
  const [tab, setTab] = useState<"collect" | "review">("collect");
  const [heading, setHeading] = useState(47);
  const [coordMode, setCoordMode] = useState<"dd" | "dms" | "utm">("dd");
  const [fieldWalk, setFieldWalk] = useState(false);
  const [pos, setPos] = useState({ lat: farm.lat, lng: farm.lng, alt: 12, acc: 4, speed: 0, dist: 0 });
  const [polygonMode, setPolygonMode] = useState(true);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState(""); const [editLat, setEditLat] = useState(""); const [editLng, setEditLng] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [marked, setMarked] = useState(false);
  const simRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const walkRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const posRef = useRef(pos); posRef.current = pos;

  useEffect(() => {
    const h = (e: Event) => { const d = e as DeviceOrientationEvent; const v = (d as any).webkitCompassHeading ?? (d.alpha ? 360 - d.alpha : null); if (v !== null) setHeading(Math.round(v)); };
    window.addEventListener("deviceorientation", h);
    simRef.current = setInterval(() => setHeading(p => ((Math.round(p + (Math.random() - 0.48) * 2.5) % 360) + 360) % 360), 120);
    return () => { window.removeEventListener("deviceorientation", h); if (simRef.current) clearInterval(simRef.current); };
  }, []);

  useEffect(() => {
    if (!fieldWalk) { if (walkRef.current) clearInterval(walkRef.current); return; }
    walkRef.current = setInterval(() => setPos(p => ({ lat: +(p.lat + (Math.random() - 0.47) * 0.00006).toFixed(7), lng: +(p.lng + (Math.random() - 0.47) * 0.00006).toFixed(7), alt: Math.round(p.alt + (Math.random() - 0.5)), acc: +(2 + Math.random() * 3).toFixed(1), speed: +(2 + Math.random() * 2.5).toFixed(1), dist: +(p.dist + 1.2 + Math.random()).toFixed(0) })), 1500);
    return () => { if (walkRef.current) clearInterval(walkRef.current); };
  }, [fieldWalk]);

  const markHere = () => {
    setWaypoints(p => [...p, { id: uid(), name: `WP${p.length + 1}`, lat: +(posRef.current.lat + (Math.random() - 0.5) * 0.00004).toFixed(7), lng: +(posRef.current.lng + (Math.random() - 0.5) * 0.00004).toFixed(7), alt: posRef.current.alt, timestamp: new Date().toLocaleString() }]);
    setMarked(true); setTimeout(() => setMarked(false), 700);
  };

  const saveEdit = () => { if (!editId) return; setWaypoints(p => p.map(w => w.id === editId ? { ...w, name: editName || w.name, lat: +editLat || w.lat, lng: +editLng || w.lng } : w)); setEditId(null); };
  const moveWP = (id: string, dir: -1 | 1) => setWaypoints(p => { const i = p.findIndex(w => w.id === id); if (i < 0 || i + dir < 0 || i + dir >= p.length) return p; const a = [...p]; [a[i], a[i + dir]] = [a[i + dir], a[i]]; return a; });

  const area = calcArea(waypoints);
  const zone = utmZone(pos.lng);
  const dirs = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  const cardDir = (h: number) => dirs[Math.round(h / 22.5) % 16];
  const fmtPos = () => {
    if (coordMode === "dms") return `${toDMS(pos.lat, false)}\n${toDMS(pos.lng, true)}`;
    if (coordMode === "utm") return `Zone ${zone}N\nE: ${(Math.round((pos.lng + 180) / 360 * 1e7) % 1000000).toString().padStart(6,"0")}\nN: ${(Math.round((pos.lat + 90) / 180 * 1e7) % 10000000).toString().padStart(7,"0")}`;
    return `${pos.lat.toFixed(6)}°N\n${pos.lng.toFixed(6)}°E`;
  };

  // SVG map
  const SW = 342, SH = 185, PAD = 26;
  const np = (() => {
    if (!waypoints.length) return [] as (Waypoint & { x: number; y: number })[];
    const lats = waypoints.map(w => w.lat), lngs = waypoints.map(w => w.lng);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const latR = maxLat - minLat || 5e-4, lngR = maxLng - minLng || 5e-4;
    return waypoints.map(w => ({ ...w, x: PAD + ((w.lng - minLng) / lngR) * (SW - 2 * PAD), y: SH - PAD - ((w.lat - minLat) / latR) * (SH - 2 * PAD) }));
  })();
  const polyStr = np.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const pathD = np.length > 1 ? np.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") + (polygonMode && np.length > 2 ? " Z" : "") : "";

  const inp = (val: string, set: (v: string) => void, lbl: string, ph: string, type?: string) => (
    <div key={lbl}>
      <p className="text-[9px] mb-0.5" style={{ color: C.muted }}>{lbl}</p>
      <input value={val} onChange={e => set(e.target.value)} placeholder={ph} type={type || "text"}
        className="w-full px-3 py-2 rounded-xl text-xs outline-none border"
        style={{ borderColor: C.border, background: C.surface, color: C.text, fontFamily: type === "number" ? C.mono : C.body }} />
    </div>
  );

  return (
    <div className="h-full flex flex-col" style={{ fontFamily: C.body, background: C.bg }}>
      <div className="shrink-0 px-4 pt-3 pb-2 border-b" style={{ borderColor: C.border, background: C.surface }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold" style={{ color: C.text }}>GPS & Field Mapping</p>
            <p className="text-[10px]" style={{ color: C.muted, fontFamily: C.mono }}>{pos.lat.toFixed(6)}°N  {pos.lng.toFixed(6)}°E</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold" style={{ color: fieldWalk ? C.green : C.faint }}>{fieldWalk ? "Field Walk ON" : "Stationary"}</p>
            <p className="text-[9px]" style={{ color: C.faint }}>±{pos.acc} m accuracy</p>
          </div>
        </div>
        <div className="flex border rounded-xl overflow-hidden mt-2" style={{ borderColor: C.border }}>
          {(["collect", "review"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className="flex-1 py-2 text-xs font-semibold"
              style={tab === t ? { background: C.primary, color: "#fff" } : { background: C.surface, color: C.muted }}>
              {t === "collect" ? "Collect Waypoints" : `Review & Edit (${waypoints.length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ scrollbarWidth: "none" }}>
        {tab === "collect" ? (
          <>
            {/* Compass + stats */}
            <div className="flex gap-3">
              <div className="shrink-0">
                <svg width="130" height="130" viewBox="0 0 130 130">
                  <circle cx="65" cy="65" r="62" fill={C.surface} stroke={C.border} strokeWidth="1.5" />
                  <circle cx="65" cy="65" r="54" fill="none" stroke={C.divider} strokeWidth="0.8" />
                  {Array.from({ length: 72 }, (_, i) => { const maj = i % 6 === 0, rad = (i * 5 * Math.PI) / 180, r1 = maj ? 46 : 50, r2 = 54; return <line key={i} x1={65 + r1 * Math.sin(rad)} y1={65 - r1 * Math.cos(rad)} x2={65 + r2 * Math.sin(rad)} y2={65 - r2 * Math.cos(rad)} stroke={maj ? C.primary : C.divider} strokeWidth={maj ? 1 : 0.6} />; })}
                  {[["N",0,"#8b3232",38],["E",90,C.text,38],["S",180,C.text,38],["W",270,C.text,38],["NE",45,C.faint,35],["SE",135,C.faint,35],["SW",225,C.faint,35],["NW",315,C.faint,35]].map(([l,a,c,r]) => { const rad=(Number(a)*Math.PI)/180; return <text key={l} x={65+Number(r)*Math.sin(rad)} y={65-Number(r)*Math.cos(rad)+3} textAnchor="middle" fill={c as string} fontSize={String(l).length===1?"9":"6"} fontWeight="600">{l}</text>; })}
                  <g transform={`rotate(${heading}, 65, 65)`}>
                    <polygon points="65,16 62,65 65,73 68,65" fill="#8b3232" opacity="0.9" />
                    <polygon points="65,114 62,65 65,73 68,65" fill={C.muted} opacity="0.7" />
                    <circle cx="65" cy="65" r="4" fill={C.amber} stroke={C.surface} strokeWidth="1.5" />
                  </g>
                  <rect x="46" y="56" width="38" height="18" rx="4" fill="rgba(255,255,255,0.85)" />
                  <text x="65" y="66" textAnchor="middle" fill={C.primary} fontSize="8" fontWeight="700" style={{ fontFamily: C.mono }}>{String(heading).padStart(3,"0")}°</text>
                  <text x="65" y="70.5" textAnchor="middle" fill={C.muted} fontSize="6">{cardDir(heading)}</text>
                </svg>
              </div>
              <div className="flex-1 space-y-1.5">
                <div className="flex rounded-xl border overflow-hidden" style={{ borderColor: C.border }}>
                  {(["dd","dms","utm"] as const).map(m => (
                    <button key={m} onClick={() => setCoordMode(m)} className="flex-1 py-1.5 text-[10px] font-semibold"
                      style={coordMode === m ? { background: C.primary, color: "#fff" } : { background: C.surface, color: C.muted }}>{m.toUpperCase()}</button>
                  ))}
                </div>
                <div className="rounded-xl border p-2.5 space-y-1.5" style={{ borderColor: C.border, background: C.surface }}>
                  {[["Position", fmtPos(), true], ["Altitude", `${pos.alt} m`, false], ["Accuracy", `±${pos.acc} m`, false], ["Speed", `${fieldWalk ? pos.speed : 0} km/h`, false], ["UTM Zone", `${zone}N · WGS84`, false]].map(([l,v,mono]) => (
                    <div key={l as string}>
                      <p className="text-[8px]" style={{ color: C.faint }}>{l}</p>
                      <p className="text-[10px] font-semibold whitespace-pre-line leading-tight" style={{ color: C.text, fontFamily: mono ? C.mono : C.body }}>{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Field walk */}
            <div className="rounded-2xl border p-3 flex items-center gap-3" style={{ background: C.surface, borderColor: fieldWalk ? `${C.primary}50` : C.border }}>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: C.text }}>Field Walk Mode</p>
                <p className="text-[10px] mt-0.5" style={{ color: C.muted }}>
                  {fieldWalk ? `Active — GPS updating · ${pos.dist} m walked` : "Enable to simulate walking around your field"}
                </p>
              </div>
              <Toggle on={fieldWalk} onToggle={() => { setFieldWalk(p => !p); }} />
            </div>

            {/* Mark button */}
            <button onClick={markHere} className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2"
              style={{ background: marked ? C.green : C.primary, color: "#fff" }}>
              <MapPin size={18} />
              {marked ? "Waypoint Marked" : `Mark Waypoint Here`}
            </button>
            <p className="text-center text-xs" style={{ color: C.faint }}>
              Stamps current position · Auto-named WP{waypoints.length + 1} · Edit name and coordinates in Review tab
            </p>

            {waypoints.length > 0 && (
              <div className="rounded-2xl border p-3 flex items-center justify-between" style={{ background: C.surface, borderColor: C.border }}>
                <div>
                  <p className="text-sm font-semibold" style={{ color: C.text }}>{waypoints.length} waypoints collected</p>
                  <p className="text-[10px]" style={{ color: area > 0 ? C.green : C.muted }}>
                    {area > 0 ? `Estimated area: ${area.toFixed(2)} ha · ${(area / 100).toFixed(4)} km²` : "3 or more points required to calculate area"}
                  </p>
                </div>
                <button onClick={() => setTab("review")} className="px-3 py-2 rounded-xl text-xs font-semibold" style={{ background: C.primary, color: "#fff" }}>Review →</button>
              </div>
            )}
          </>
        ) : (
          <>
            {/* SVG map */}
            <div className="rounded-2xl border overflow-hidden" style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: C.border, background: C.surface }}>
                <p className="text-xs font-semibold" style={{ color: C.text }}>Field Boundary Map</p>
                <div className="flex gap-2">
                  <button onClick={() => setPolygonMode(p => !p)} className="text-[10px] px-2 py-1 rounded-lg border font-semibold"
                    style={polygonMode ? { background: C.pLight, color: C.primary, borderColor: `${C.primary}30` } : { borderColor: C.border, color: C.muted }}>
                    {polygonMode ? "Polygon" : "Path"}
                  </button>
                  {waypoints.length > 0 && (
                    <button onClick={() => exportKML(waypoints, farm.name)} className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg border" style={{ borderColor: C.border, color: C.muted }}>
                      <Share2 size={9} /> KML
                    </button>
                  )}
                </div>
              </div>
              <svg viewBox={`0 0 ${SW} ${SH}`} width="100%" height={SH} style={{ display: "block", background: "#e8f0e0" }}>
                {Array.from({ length: 8 }, (_, i) => <line key={`v${i}`} x1={i*(SW/7)} y1={0} x2={i*(SW/7)} y2={SH} stroke="rgba(45,90,27,0.10)" strokeWidth="0.5" />)}
                {Array.from({ length: 5 }, (_, i) => <line key={`h${i}`} x1={0} y1={i*(SH/4)} x2={SW} y2={i*(SH/4)} stroke="rgba(45,90,27,0.10)" strokeWidth="0.5" />)}
                {polygonMode && np.length > 2 && <polygon points={polyStr} fill="rgba(45,90,27,0.10)" stroke="none" />}
                {pathD && <path d={pathD} fill="none" stroke={C.primary} strokeWidth="1.5" strokeDasharray={polygonMode ? "none" : "5 3"} opacity="0.8" />}
                {np.map((p, i) => (
                  <g key={p.id}>
                    <circle cx={p.x} cy={p.y} r="10" fill={C.surface} stroke={C.primary} strokeWidth="1.5" />
                    <text x={p.x} y={p.y + 3.5} textAnchor="middle" fill={C.primary} fontSize="7" fontWeight="700">{i + 1}</text>
                    <text x={p.x} y={p.y - 13} textAnchor="middle" fill={C.muted} fontSize="6">{p.name}</text>
                  </g>
                ))}
                {polygonMode && area > 0 && (
                  <>
                    <rect x={SW/2-38} y={SH/2-9} width="76" height="18" rx="4" fill="rgba(255,255,255,0.85)" />
                    <text x={SW/2} y={SH/2+4} textAnchor="middle" fill={C.primary} fontSize="9" fontWeight="700">{area.toFixed(2)} ha</text>
                  </>
                )}
                {np.length === 0 && (
                  <text x={SW/2} y={SH/2} textAnchor="middle" fill={C.faint} fontSize="11">No waypoints yet — Collect tab to add</text>
                )}
              </svg>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              {[{ l: "Waypoints", v: `${waypoints.length}`, c: C.text }, { l: "Area (ha)", v: area > 0 ? area.toFixed(2) : "—", c: C.primary }, { l: "Area (km²)", v: area > 0 ? (area / 100).toFixed(4) : "—", c: C.primary }].map(({ l, v, c }) => (
                <div key={l} className="rounded-xl border p-2.5 text-center" style={{ borderColor: C.border, background: C.surface }}>
                  <p className="text-[9px]" style={{ color: C.faint }}>{l}</p>
                  <p className="text-sm font-bold mt-0.5" style={{ color: c, fontFamily: C.mono }}>{v}</p>
                </div>
              ))}
            </div>

            {/* Waypoint list */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold" style={{ color: C.text }}>Waypoints</p>
                <button onClick={() => setTab("collect")} className="text-xs px-3 py-1.5 rounded-xl border" style={{ borderColor: C.border, color: C.muted }}>← Add More</button>
              </div>
              {waypoints.length === 0 && (
                <div className="flex flex-col items-center py-8 text-center">
                  <MapPin size={28} style={{ color: C.faint }} className="mb-2" />
                  <p className="text-sm" style={{ color: C.muted }}>No waypoints. Go to Collect tab, walk the field boundary, and tap Mark Waypoint at each corner.</p>
                </div>
              )}
              <div className="space-y-2">
                {waypoints.map((wp, idx) => (
                  <div key={wp.id} className="rounded-2xl border overflow-hidden" style={{ borderColor: C.border, background: C.surface }}>
                    {editId !== wp.id ? (
                      <div className="flex items-center gap-2.5 p-3">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-bold text-xs border" style={{ borderColor: C.border, color: C.primary }}>{idx + 1}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold" style={{ color: C.text }}>{wp.name}</p>
                          <p className="text-[10px]" style={{ color: C.faint, fontFamily: C.mono }}>{wp.lat.toFixed(5)}, {wp.lng.toFixed(5)} · {wp.alt} m</p>
                          <p className="text-[9px]" style={{ color: C.faint }}>{wp.timestamp}</p>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <button onClick={() => moveWP(wp.id, -1)} disabled={idx === 0} className="w-6 h-6 rounded-lg border flex items-center justify-center" style={{ borderColor: C.border, opacity: idx === 0 ? 0.3 : 1 }}><ArrowUp size={10} style={{ color: C.muted }} /></button>
                          <button onClick={() => moveWP(wp.id, 1)} disabled={idx === waypoints.length - 1} className="w-6 h-6 rounded-lg border flex items-center justify-center" style={{ borderColor: C.border, opacity: idx === waypoints.length - 1 ? 0.3 : 1 }}><ArrowDown size={10} style={{ color: C.muted }} /></button>
                        </div>
                        <button onClick={() => { setEditId(wp.id); setEditName(wp.name); setEditLat(wp.lat.toFixed(7)); setEditLng(wp.lng.toFixed(7)); }} className="w-7 h-7 rounded-xl border flex items-center justify-center" style={{ borderColor: C.border }}><FileText size={12} style={{ color: C.muted }} /></button>
                        {confirmId === wp.id ? (
                          <div className="flex flex-col gap-0.5">
                            <button onClick={() => { setWaypoints(p => p.filter(w => w.id !== wp.id)); setConfirmId(null); }} className="text-[9px] px-1.5 py-0.5 rounded font-bold" style={{ color: C.red, background: C.rLight }}>Delete</button>
                            <button onClick={() => setConfirmId(null)} className="text-[9px] px-1.5 py-0.5 rounded" style={{ color: C.muted }}>No</button>
                          </div>
                        ) : (
                          <button onClick={() => setConfirmId(wp.id)} className="w-7 h-7 rounded-xl border flex items-center justify-center" style={{ borderColor: C.border }}><Trash2 size={12} style={{ color: C.red }} /></button>
                        )}
                      </div>
                    ) : (
                      <div className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold" style={{ color: C.primary }}>Edit WP{idx + 1}</p>
                          <div className="flex gap-1.5">
                            <button onClick={saveEdit} className="px-3 py-1 rounded-lg text-xs font-semibold" style={{ background: C.primary, color: "#fff" }}>Save</button>
                            <button onClick={() => setEditId(null)} className="px-2 py-1 rounded-lg text-xs border" style={{ borderColor: C.border, color: C.muted }}>Cancel</button>
                          </div>
                        </div>
                        {inp(editName, setEditName, "Name", "Waypoint name")}
                        <div className="grid grid-cols-2 gap-2">
                          {inp(editLat, setEditLat, "Latitude", "16.3067", "number")}
                          {inp(editLng, setEditLng, "Longitude", "80.4365", "number")}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {waypoints.length > 0 && (
              <div className="rounded-2xl border p-3" style={{ background: C.surface, borderColor: C.border }}>
                <p className="text-xs font-semibold mb-2" style={{ color: C.text }}>Export Field Boundary</p>
                <div className="flex flex-wrap gap-2">
                  {[{ f: "KML", act: () => exportKML(waypoints, farm.name) }, { f: "CSV", act: () => { const csv = `Name,Latitude,Longitude,Altitude\n${waypoints.map(w => `${w.name},${w.lat},${w.lng},${w.alt}`).join("\n")}`; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `${farm.name.replace(/\s+/g,"_")}.csv`; a.click(); } }, { f: "GeoJSON", act: () => { const gj = JSON.stringify({ type: "FeatureCollection", features: waypoints.map(w => ({ type: "Feature", properties: { name: w.name }, geometry: { type: "Point", coordinates: [w.lng, w.lat, w.alt] } })) }, null, 2); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([gj], { type: "application/json" })); a.download = `${farm.name.replace(/\s+/g,"_")}.geojson`; a.click(); } }].map(({ f, act }) => (
                    <button key={f} onClick={act} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold" style={{ borderColor: C.border, color: C.muted }}>
                      <Download size={11} /> {f}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── AI screen ─────────────────────────────────────────────────────────────────
function AIScreen({ messages, setMessages, input, setInput, farm }: {
  messages: Message[]; setMessages: (m: Message[]) => void;
  input: string; setInput: (s: string) => void; farm: Farm;
}) {
  const [transLang, setTransLang] = useState<"en" | "te" | "hi">("en");
  const [translating, setTranslating] = useState<Record<number, boolean>>({});
  const [translations, setTranslations] = useState<Record<number, {
    finding: string; method: string; causes: string[]; action: string;
  }>>({});

  const doTranslate = async (msgIdx: number, structured: NonNullable<Message["structured"]>) => {
    if (transLang === "en") return;
    setTranslating(p => ({ ...p, [msgIdx]: true }));
    try {
      const [finding, method, action, ...causesTrans] = await Promise.all([
        translateText(structured.finding, transLang),
        translateText(structured.method, transLang),
        translateText(structured.action, transLang),
        ...structured.causes.map(c => translateText(c, transLang)),
      ]);
      setTranslations(p => ({
        ...p,
        [msgIdx]: { finding, method, causes: causesTrans, action },
      }));
    } catch {
      // fallback: keep English
    }
    setTranslating(p => ({ ...p, [msgIdx]: false }));
  };

  const send = () => {
    if (!input.trim()) return;
    const q = input;
    setMessages([...messages, { role: "user", text: q }, { role: "ai", text: "", structured: aiRespond(q, farm) }]);
    setInput("");
  };

  const LANG_LABELS: Record<string, string> = { en: "EN", te: "తెలుగు", hi: "हिंदी" };

  return (
    <div className="h-full flex flex-col" style={{ fontFamily: C.body, background: C.bg }}>
      <div className="shrink-0 px-4 pt-3 pb-3 border-b" style={{ borderColor: C.border, background: C.surface }}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: C.pLight }}>
            <Bot size={17} style={{ color: C.primary }} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold" style={{ color: C.text }}>Krishti Field Advisor</p>
            <p className="text-[10px]" style={{ color: C.muted }}>Answers based on satellite data · Always verify in the field</p>
          </div>
          {/* Language selector */}
          <div className="flex border rounded-lg overflow-hidden shrink-0" style={{ borderColor: C.border }}>
            {(["en", "te", "hi"] as const).map(l => (
              <button
                key={l}
                onClick={() => setTransLang(l)}
                className="px-1.5 py-1 text-[9px] font-semibold transition-all"
                style={{
                  background: transLang === l ? C.primary : "transparent",
                  color: transLang === l ? "#fff" : C.muted,
                }}
              >
                {LANG_LABELS[l]}
              </button>
            ))}
          </div>
        </div>
        {transLang !== "en" && (
          <div className="mt-1.5 rounded-lg p-1.5" style={{ background: C.pLight }}>
            <p className="text-[9px] text-center" style={{ color: C.primary }}>
              Responses will have a <strong>Translate</strong> button to show in {LANG_LABELS[transLang]}
            </p>
          </div>
        )}
        <div className="mt-2 rounded-xl p-2.5" style={{ background: C.aLight, border: `1px solid ${C.amber}30` }}>
          <p className="text-[10px] leading-relaxed" style={{ color: C.amber }}>
            This advisor interprets satellite data and weather. It does not replace physical crop inspection or advice from a licensed agronomist.
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4" style={{ scrollbarWidth: "none" }}>
        {messages.map((msg, i) =>
          msg.role === "user" ? (
            <div key={i} className="flex justify-end">
              <div className="rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[78%]" style={{ background: C.primary, color: "#fff" }}>
                <p className="text-sm">{msg.text}</p>
              </div>
            </div>
          ) : msg.structured ? (
            <div key={i}>
              <AIMessageCard
                finding={translations[i]?.finding || msg.structured.finding}
                method={translations[i]?.method || msg.structured.method}
                causes={translations[i]?.causes || msg.structured.causes}
                action={translations[i]?.action || msg.structured.action}
                confidence={msg.structured.confidence}
                farmName={farm.name}
              />
              {transLang !== "en" && (
                <div className="mt-1 flex justify-end">
                  <button
                    onClick={() => doTranslate(i, msg.structured)}
                    disabled={translating[i]}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold border transition-all"
                    style={{
                      borderColor: translations[i] ? C.primary + "40" : C.border,
                      color: translations[i] ? C.primary : C.muted,
                      background: translations[i] ? C.pLight : "transparent",
                    }}
                  >
                    {translating[i] ? (
                      <><Activity size={10} className="animate-spin" /> Translating…</>
                    ) : translations[i] ? (
                      <><CheckCircle size={10} /> Translated to {LANG_LABELS[transLang]}</>
                    ) : (
                      <><Languages size={10} /> Translate to {LANG_LABELS[transLang]}</>
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : null
        )}
      </div>

      <div className="shrink-0 px-4 pb-4 pt-2 border-t" style={{ borderColor: C.border, background: C.surface }}>
        <div className="flex gap-1.5 mb-2 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {["My crop is yellowing", "Should I irrigate?", "Pest risk today", "Explain NDWI", "Soil conditions"].map(q => (
            <button key={q} onClick={() => setInput(q)} className="px-2.5 py-1 rounded-full text-[10px] font-medium shrink-0 border" style={{ borderColor: C.border, color: C.muted, background: C.surface }}>{q}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-2xl border px-4 py-2.5" style={{ borderColor: C.border, background: C.surface }}>
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Ask about your crop or field…" className="flex-1 bg-transparent text-sm outline-none" style={{ color: C.text, fontFamily: C.body }} />
          <button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: C.panel }}><Mic size={14} style={{ color: C.faint }} /></button>
          <button onClick={send} className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: C.primary }}><Send size={13} color="#fff" /></button>
        </div>
      </div>
    </div>
  );
}

// ── WMO weather code → emoji + description ────────────────────────────────────
const WMO_CODES: Record<number, [string, string]> = {
  0:["☀️","Clear sky"], 1:["🌤️","Mainly clear"], 2:["⛅","Partly cloudy"], 3:["☁️","Overcast"],
  45:["🌫️","Fog"], 48:["🌫️","Icing fog"], 51:["🌦️","Light drizzle"], 53:["🌦️","Drizzle"],
  55:["🌧️","Heavy drizzle"], 61:["🌧️","Slight rain"], 63:["🌧️","Moderate rain"],
  65:["🌧️","Heavy rain"], 71:["🌨️","Slight snow"], 80:["🌦️","Rain showers"],
  81:["🌧️","Moderate showers"], 95:["⛈️","Thunderstorm"], 99:["⛈️","Heavy storm"],
};
const wmo = (c: number) => WMO_CODES[c] ?? WMO_CODES[Math.floor(c/10)*10] ?? ["🌡️", `Code ${c}`];
const dayName = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "short" });
const calcGDD = (max: number, min: number, base = 10) => Math.max(0, (max + min) / 2 - base);

// ── Real Open-Meteo weather (no API key needed, CORS-safe) ────────────────────
interface WeatherData {
  current: { temp: number; apparent: number; humidity: number; wind: number; code: number; precip: number; };
  daily: { date: string; max: number; min: number; precip: number; code: number; et0: number; uv: number; }[];
  fetchTime: string;
}
function useOpenMeteo(lat: number, lng: number) {
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setLoading(true); setError(null);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,et0_fao_evapotranspiration,uv_index_max&timezone=auto&forecast_days=7`)
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(d => {
        setData({
          current: { temp: Math.round(d.current.temperature_2m), apparent: Math.round(d.current.apparent_temperature), humidity: Math.round(d.current.relative_humidity_2m), wind: Math.round(d.current.wind_speed_10m), code: d.current.weather_code, precip: d.current.precipitation },
          daily: d.daily.time.map((date: string, i: number) => ({ date, max: Math.round(d.daily.temperature_2m_max[i]), min: Math.round(d.daily.temperature_2m_min[i]), precip: +(d.daily.precipitation_sum[i]??0).toFixed(1), code: d.daily.weather_code[i], et0: +(d.daily.et0_fao_evapotranspiration[i]??0).toFixed(1), uv: +(d.daily.uv_index_max[i]??0).toFixed(0) })),
          fetchTime: new Date().toLocaleTimeString(),
        });
        setLoading(false);
      })
      .catch(() => { setError("Could not load weather. Check internet connection."); setLoading(false); });
  }, [lat, lng]);
  return { data, loading, error };
}

// ── Real SoilGrids soil data (no API key, CORS-safe) ─────────────────────────
interface SoilData {
  ph: number; soc: number; clay: number; sand: number; silt: number; fetchTime: string;
}
function useSoilGrids(lat: number, lng: number) {
  const [data, setData] = useState<SoilData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setLoading(true); setError(null);
    fetch(`https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lng}&lat=${lat}&property=phh2o&property=soc&property=clay&property=sand&depth=0-5cm&value=mean`)
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(d => {
        const get = (name: string) => {
          const lyr = (d.properties?.layers ?? []).find((l: any) => l.name === name);
          return lyr?.depths?.[0]?.values?.mean ?? null;
        };
        const clay = get("clay"); const sand = get("sand");
        setData({
          ph: clay !== null ? +(get("phh2o") / 10).toFixed(1) : 6.5,
          soc: clay !== null ? +(get("soc") / 10).toFixed(2) : 1.2,
          clay: clay !== null ? +(clay / 10).toFixed(1) : 28,
          sand: sand !== null ? +(sand / 10).toFixed(1) : 42,
          silt: clay !== null && sand !== null ? +((1000 - clay - sand) / 10).toFixed(1) : 30,
          fetchTime: new Date().toLocaleTimeString(),
        });
        setLoading(false);
      })
      .catch(() => { setError("Could not load soil data."); setLoading(false); });
  }, [lat, lng]);
  return { data, loading, error };
}

// ── Reverse geocode farm location (Nominatim, no key) ────────────────────────
function useLocationName(lat: number, lng: number, fallback: string) {
  const [name, setName] = useState(fallback);
  useEffect(() => {
    fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=10`, { headers: { "Accept-Language": "en" } })
      .then(r => r.json())
      .then(d => {
        const a = d.address ?? {};
        const loc = [a.village ?? a.town ?? a.city ?? a.county, a.state].filter(Boolean).join(", ");
        if (loc) setName(loc);
      })
      .catch(() => {});
  }, [lat, lng]);
  return name;
}

// ── More screen ───────────────────────────────────────────────────────────────
function MoreScreen({ alerts, dismissed, onDismiss, onSignOut, farm }: {
  alerts: AlertItem[]; dismissed: Set<string>; onDismiss: (id: string) => void;
  onSignOut: () => void; farm: Farm;
}) {
  const { data: wx, loading: wxLoading, error: wxError } = useOpenMeteo(farm.lat, farm.lng);
  const { data: soil, loading: soilLoading, error: soilError } = useSoilGrids(farm.lat, farm.lng);
  const locationName = useLocationName(farm.lat, farm.lng, farm.location);
  const [sub, setSub] = useState<MoreSub>(null);
  const gid = useId().replace(/:/g,"");
  const [range, setRange] = useState<"30d"|"90d"|"1y">("30d");
  const data = CHART[range];
  const active = alerts.filter(a => !dismissed.has(a.id));
  const SEV = { info: { c: C.primary, bg: C.pLight, Icon: Info }, caution: { c: C.amber, bg: C.aLight, Icon: AlertTriangle }, critical: { c: C.red, bg: C.rLight, Icon: AlertCircle } } as const;

  if (sub) return (
    <div className="h-full flex flex-col" style={{ fontFamily: C.body, background: C.bg }}>
      <div className="shrink-0 flex items-center gap-2.5 px-4 pt-3 pb-2.5 border-b" style={{ borderColor: C.border, background: C.surface }}>
        <button onClick={() => setSub(null)} className="w-8 h-8 rounded-xl border flex items-center justify-center" style={{ borderColor: C.border }}><ChevronLeft size={15} style={{ color: C.text }} /></button>
        <p className="font-bold" style={{ color: C.text }}>{sub === "weather" ? "Weather" : sub === "analytics" ? "Crop Analytics" : "Alerts"}</p>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ scrollbarWidth: "none" }}>
        {sub !== "weather" && <DemoNotice />}
        {sub === "weather" && (
          <>
            {wxLoading && (
              <div className="rounded-2xl border p-8 flex flex-col items-center" style={{ background: C.surface, borderColor: C.border }}>
                <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin mb-3" style={{ borderColor: `${C.primary}40`, borderTopColor: C.primary }} />
                <p className="text-sm" style={{ color: C.muted }}>Fetching live weather for {farm.name}…</p>
                <p className="text-[10px] mt-1" style={{ color: C.faint }}>Open-Meteo · {farm.lat.toFixed(4)}°N {farm.lng.toFixed(4)}°E</p>
              </div>
            )}
            {wxError && (
              <div className="rounded-2xl border p-4" style={{ background: C.rLight, borderColor: `${C.red}30` }}>
                <p className="text-sm font-semibold" style={{ color: C.red }}>Weather unavailable</p>
                <p className="text-xs mt-1" style={{ color: C.muted }}>{wxError}</p>
              </div>
            )}
            {wx && !wxLoading && (
              <>
                <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-end gap-2">
                        <span className="text-4xl font-bold" style={{ color: C.text }}>{wx.current.temp}°C</span>
                        <span className="text-2xl mb-1">{wmo(wx.current.code)[0]}</span>
                      </div>
                      <p className="text-sm mt-0.5" style={{ color: C.muted }}>{wmo(wx.current.code)[1]} · Feels like {wx.current.apparent}°C</p>
                      <p className="text-[10px] mt-0.5 flex items-center gap-1" style={{ color: C.faint }}>
                        <MapPin size={9}/> {locationName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-semibold" style={{ color: C.primary }}>Open-Meteo · LIVE</p>
                      <p className="text-[9px]" style={{ color: C.faint }}>Updated {wx.fetchTime}</p>
                      <p className="text-[9px]" style={{ color: C.faint }}>{farm.lat.toFixed(4)}°N</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[["Humidity", `${wx.current.humidity}%`], ["Wind", `${wx.current.wind} km/h`], ["Precip", `${wx.current.precip} mm`]].map(([l,v]) => (
                      <div key={l} className="rounded-xl p-2 text-center" style={{ background: C.panel }}>
                        <p className="text-[9px]" style={{ color: C.faint }}>{l}</p>
                        <p className="text-[11px] font-bold mt-0.5" style={{ color: C.text }}>{v}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold" style={{ color: C.text }}>7-Day Forecast</p>
                    <p className="text-[9px]" style={{ color: C.faint }}>Open-Meteo · {farm.lat.toFixed(3)}°N {farm.lng.toFixed(3)}°E</p>
                  </div>
                  {wx.daily.map(d => {
                    const maxPrecip = Math.max(...wx.daily.map(x => x.precip), 1);
                    return (
                      <div key={d.date} className="flex items-center gap-2.5 py-1.5 border-b last:border-0" style={{ borderColor: C.divider }}>
                        <span className="text-xs w-8 shrink-0" style={{ color: C.muted }}>{dayName(d.date)}</span>
                        <span className="text-lg w-6 shrink-0">{wmo(d.code)[0]}</span>
                        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: C.panel }}>
                          <div className="h-full rounded-full" style={{ width: `${(d.precip / maxPrecip) * 100}%`, background: "#4A78A8" }} />
                        </div>
                        <span className="text-[9px] w-10 text-right shrink-0" style={{ color: "#4A78A8" }}>{d.precip} mm</span>
                        <span className="text-xs font-semibold w-14 text-right shrink-0" style={{ color: C.text }}>{d.max}° <span style={{ color: C.faint, fontWeight: 400 }}>/{d.min}°</span></span>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
                  <p className="text-sm font-semibold mb-3" style={{ color: C.text }}>Agrometeorology</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["ET₀ today", wx.daily[0] ? `${wx.daily[0].et0} mm` : "—"],
                      ["GDD today", wx.daily[0] ? `${calcGDD(wx.daily[0].max, wx.daily[0].min).toFixed(1)} °C·day` : "—"],
                      ["UV Index", wx.daily[0] ? `${wx.daily[0].uv}` : "—"],
                      ["Heat Stress", wx.current.temp > 38 ? "High" : wx.current.temp > 34 ? "Moderate" : "Low"],
                      ["7-day Total Rain", `${wx.daily.reduce((s, d) => s + d.precip, 0).toFixed(1)} mm`],
                      ["Frost Risk", wx.daily.some(d => d.min < 4) ? "Possible" : "None"],
                    ].map(([l, v]) => (
                      <div key={l} className="rounded-xl p-2.5" style={{ background: C.panel }}>
                        <p className="text-[10px]" style={{ color: C.faint }}>{l}</p>
                        <p className="text-sm font-semibold mt-0.5" style={{ color: C.text }}>{v}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-[9px] mt-2" style={{ color: C.faint }}>
                    All values from Open-Meteo ERA5 reanalysis · Coordinates: {farm.lat.toFixed(5)}°N, {farm.lng.toFixed(5)}°E
                  </p>
                </div>
              </>
            )}

            {/* Soil data */}
            <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold" style={{ color: C.text }}>Soil Properties</p>
                <p className="text-[9px]" style={{ color: C.faint }}>SoilGrids v2.0 · ISRIC · 0–5 cm</p>
              </div>
              {soilLoading && <p className="text-xs text-center py-2" style={{ color: C.muted }}>Loading soil data…</p>}
              {soilError && <p className="text-xs" style={{ color: C.red }}>{soilError}</p>}
              {soil && !soilLoading && (
                <>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {[
                      ["pH (0–5 cm)", `${soil.ph}`, soil.ph >= 6 && soil.ph <= 7.5 ? C.green : C.amber],
                      ["Organic Carbon", `${soil.soc} g/kg`, soil.soc > 10 ? C.green : C.amber],
                      ["Clay", `${soil.clay} %`, C.text],
                      ["Sand", `${soil.sand} %`, C.text],
                      ["Silt", `${soil.silt} %`, C.text],
                      ["Texture", soil.clay > 40 ? "Heavy clay" : soil.sand > 70 ? "Sandy" : soil.clay > 25 ? "Clay loam" : "Loam", C.text],
                    ].map(([l, v, color]) => (
                      <div key={l} className="rounded-xl p-2.5" style={{ background: C.panel }}>
                        <p className="text-[10px]" style={{ color: C.faint }}>{l}</p>
                        <p className="text-sm font-semibold mt-0.5" style={{ color: color as string, fontFamily: C.mono }}>{v}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-[9px]" style={{ color: C.faint }}>
                    Source: ISRIC SoilGrids v2.0 · Statistical soil model · Accuracy ±15% · Updated {soil.fetchTime}
                  </p>
                </>
              )}
            </div>
          </>
        )}
        {sub === "analytics" && (
          <>
            <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold" style={{ color: C.text }}>NDVI / EVI Time Series</p>
                  <p className="text-[9px]" style={{ color: C.faint }}>Sentinel-2 · Demo data</p>
                </div>
                <div className="flex border rounded-lg overflow-hidden" style={{ borderColor: C.border }}>
                  {(["30d","90d","1y"] as const).map(r => (
                    <button key={r} onClick={() => setRange(r)} className="px-2.5 py-1 text-[10px] font-semibold"
                      style={range === r ? { background: C.primary, color: "#fff" } : { color: C.muted }}>{r === "30d" ? "30D" : r === "90d" ? "90D" : "1Y"}</button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={140}>
                <AreaChart data={data} margin={{ top: 5, right: 5, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`ng-${gid}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.green} stopOpacity={0.25} /><stop offset="100%" stopColor={C.green} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id={`eg-${gid}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.amber} stopOpacity={0.2} /><stop offset="100%" stopColor={C.amber} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="i" tick={{ fontSize: 9, fill: C.faint }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis domain={[0.1,1]} tick={{ fontSize: 9, fill: C.faint }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 11, color: C.text }} />
                  <Area type="monotone" dataKey="ndvi" stroke={C.green} strokeWidth={2} fill={`url(#ng-${gid})`} name="NDVI" />
                  <Area type="monotone" dataKey="evi" stroke={C.amber} strokeWidth={1.5} fill={`url(#eg-${gid})`} name="EVI" strokeDasharray="4 2" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
              <p className="text-sm font-semibold mb-2" style={{ color: C.text }}>Crop Growth Timeline</p>
              <p className="text-[10px] leading-relaxed mb-3" style={{ color: C.muted }}>
                The timeline shows how satellite-measured NDVI changes through your crop's lifecycle from sowing to harvest. Move the slider to explore past weeks. NDVI rises as the crop grows and declines at maturity. Update your crop stage in the farm settings to improve accuracy.
              </p>
              <div className="flex justify-between text-[8px] mb-1" style={{ color: C.faint }}>
                {["Sow","Germ.","Veg.","Tiller","Flower","Fill","Harvest"].map(s => <span key={s}>{s}</span>)}
              </div>
              <div className="h-1.5 rounded-full overflow-hidden mb-1" style={{ background: C.panel }}>
                <div className="h-full rounded-full" style={{ width: "62%", background: `linear-gradient(90deg, ${C.green}, ${C.amber})` }} />
              </div>
              <input type="range" min={0} max={10} defaultValue={6} className="w-full mb-3" style={{ accentColor: C.primary }} />
              <div className="grid grid-cols-3 gap-2">
                {[["NDVI","0.74"],["Biomass (est.)","4.6 t/ha"],["Health","74%"]].map(([l,v]) => (
                  <div key={l} className="rounded-xl p-2" style={{ background: C.panel }}>
                    <p className="text-[9px]" style={{ color: C.faint }}>{l}</p>
                    <p className="text-xs font-bold mt-0.5" style={{ color: C.text, fontFamily: C.mono }}>{v}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
              <p className="text-sm font-semibold mb-3" style={{ color: C.text }}>Season Comparison (NDVI)</p>
              {[["This season","74",C.green],["Last season","68",C.amber],["5-year average","65",C.faint]].map(([l,v,c]) => (
                <div key={l as string} className="flex items-center gap-3 mb-2.5 last:mb-0">
                  <span className="text-xs w-24 shrink-0" style={{ color: C.muted }}>{l}</span>
                  <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: C.panel }}><div className="h-full rounded-full" style={{ width: `${v}%`, background: c as string }} /></div>
                  <span className="text-xs font-semibold w-6 shrink-0" style={{ color: C.text, fontFamily: C.mono }}>{v}</span>
                </div>
              ))}
              <p className="text-[9px] mt-2" style={{ color: C.faint }}>Demo values. Real historical comparison requires Sentinel-2 API access for your field coordinates.</p>
            </div>
          </>
        )}
        {sub === "alerts" && (
          <>
            {active.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <CheckCircle size={36} style={{ color: C.green }} className="mb-3" />
                <p className="font-semibold" style={{ color: C.text }}>No active alerts</p>
                <p className="text-sm mt-1" style={{ color: C.muted }}>All conditions are within normal range.</p>
              </div>
            ) : active.map(a => {
              const s = SEV[a.severity]; const S = s.Icon;
              return (
                <div key={a.id} className="rounded-2xl border p-4" style={{ background: s.bg, borderColor: `${s.c}30` }}>
                  <div className="flex items-start gap-3">
                    <S size={16} style={{ color: s.c }} className="shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold" style={{ color: C.text }}>{a.title}</p>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: C.muted }}>{a.body}</p>
                      <p className="text-[10px] mt-1.5" style={{ color: C.faint }}>Source: {a.src} · {a.time}</p>
                    </div>
                    <button onClick={() => onDismiss(a.id)} className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0" style={{ borderColor: C.border }}>
                      <X size={10} style={{ color: C.faint }} />
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
              <p className="text-xs font-semibold mb-3" style={{ color: C.text }}>Free Data Sources Used</p>
              <div className="space-y-1.5">
                {[["Sentinel-2","ESA · 10 m multispectral · 5-day revisit"],["Sentinel-1 SAR","ESA · 20 m radar · weekly"],["Landsat-9","USGS/NASA · 30 m · 16-day revisit"],["Open-Meteo","Reanalysis weather · hourly"],["SRTM DEM","NASA · 30 m elevation"],["SoilGrids v2","ISRIC · soil properties baseline"]].map(([n,d]) => (
                  <div key={n} className="flex items-start gap-2">
                    <Check size={11} style={{ color: C.primary }} className="shrink-0 mt-0.5" />
                    <div><p className="text-[11px] font-semibold" style={{ color: C.text }}>{n}</p><p className="text-[9px]" style={{ color: C.faint }}>{d}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full overflow-y-auto px-4 pt-4 pb-6 space-y-3" style={{ fontFamily: C.body, background: C.bg, scrollbarWidth: "none" }}>
      <p className="font-bold" style={{ color: C.text }}>More</p>
      <div className="space-y-2">
        {[
          { id: "weather" as MoreSub, icon: <CloudSun size={20} style={{ color: C.primary }} />, title: "Weather", desc: `Live · ${farm.location} · Open-Meteo` },
          { id: "analytics" as MoreSub, icon: <TrendingUp size={20} style={{ color: C.primary }} />, title: "Crop Analytics", desc: "NDVI trends · Growth timeline · Season comparison" },
          { id: "alerts" as MoreSub, icon: <Bell size={20} style={{ color: C.amber }} />, title: "Alerts", desc: "Satellite-triggered advisories", badge: active.length },
        ].map(({ id, icon, title, desc, badge }) => (
          <button key={id} onClick={() => setSub(id)} className="w-full flex items-center gap-3.5 p-4 rounded-2xl border text-left"
            style={{ background: C.surface, borderColor: C.border }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: C.panel }}>{icon}</div>
            <div className="flex-1"><p className="font-semibold" style={{ color: C.text }}>{title}</p><p className="text-xs mt-0.5" style={{ color: C.muted }}>{desc}</p></div>
            {badge ? <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: C.amber, color: "#fff" }}>{badge}</span> : <ChevronRight size={15} style={{ color: C.faint }} />}
          </button>
        ))}
      </div>
      <div className="rounded-2xl border p-4" style={{ background: C.surface, borderColor: C.border }}>
        <p className="text-xs font-semibold mb-2" style={{ color: C.text }}>About Krishti</p>
        <p className="text-xs leading-relaxed" style={{ color: C.muted }}>
          Open-source precision agriculture platform. Combines free satellite imagery, weather data, soil information, and AI to provide actionable field insights for farmers and agronomists.
        </p>
        <p className="text-xs mt-2 leading-relaxed" style={{ color: C.faint }}>
          Data sources: ESA Copernicus (Sentinel-2, Sentinel-1) · NASA/USGS (Landsat, SRTM) · Open-Meteo · ISRIC SoilGrids. All free and publicly available.
        </p>
        <div className="flex gap-2 mt-3">
          <span className="text-[10px] px-2 py-1 rounded-lg" style={{ background: C.pLight, color: C.primary }}>v1.0 MVP</span>
          <span className="text-[10px] px-2 py-1 rounded-lg" style={{ background: C.aLight, color: C.amber }}>Demo Mode</span>
        </div>
      </div>
      <button onClick={onSignOut} className="flex items-center gap-2 text-sm font-medium px-4 py-3 rounded-2xl border w-full" style={{ borderColor: C.border, color: C.muted, background: C.surface }}>
        <LogOut size={15} /> Sign out
      </button>
    </div>
  );
}

// ── Status bar ────────────────────────────────────────────────────────────────
function StatusBar() {
  return (
    <div className="shrink-0 px-8 pt-14 pb-1 flex items-center justify-between" style={{ background: C.bg }}>
      <span className="text-[12px] font-semibold" style={{ color: C.muted, fontFamily: C.mono }}>9:41</span>
      <div className="flex items-center gap-1.5" style={{ color: C.muted }}>
        <svg width="16" height="12" viewBox="0 0 17 12" fill="currentColor"><rect x="0" y="7" width="3" height="5" rx="0.7"/><rect x="4.5" y="4" width="3" height="8" rx="0.7"/><rect x="9" y="1.5" width="3" height="10.5" rx="0.7"/><rect x="13.5" y="0" width="3" height="12" rx="0.7" opacity="0.3"/></svg>
        <svg width="13" height="11" viewBox="0 0 14 11" fill="currentColor"><path d="M7 2.5C9.7 2.5 12.1 3.7 13.7 5.7L14 5 7 0 0 5l.3.7C1.9 3.7 4.3 2.5 7 2.5z" opacity="0.3"/><path d="M7 5.5c1.7 0 3.2.8 4.2 2L12 7l-5-3.5L2 7l.8.5C3.8 6.3 5.3 5.5 7 5.5z" opacity="0.6"/><path d="M7 8.5c.8 0 1.6.3 2.1.9L10 9l-3-2-3 2 .9.6c.5-.6 1.3-.9 2.1-.9z"/><circle cx="7" cy="10.5" r="1.2"/></svg>
        <svg width="21" height="12" viewBox="0 0 22 12" fill="none"><rect x="0.5" y="0.5" width="18" height="11" rx="2.5" stroke="currentColor" strokeOpacity="0.4"/><rect x="2" y="2" width="11" height="8" rx="1.5" fill="currentColor"/><path d="M19.5 4.5v3c.8-.4 1.5-1.1 1.5-1.5s-.7-1.1-1.5-1.5z" fill="currentColor" fillOpacity="0.4"/></svg>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [authUser, setAuthUser] = useLocalStorage<{ name: string; email: string; token: string; exp: number } | null>("k-auth", null);
  const [farms, setFarms] = useLocalStorage<Farm[]>("k-farms", INIT_FARMS);
  const [selectedFarm, setSelectedFarm] = useState<Farm>(() => farms[0] ?? INIT_FARMS[0]);
  const [screen, setScreen] = useState<Screen>("home");
  const [dashMode, setDashMode] = useState<DashMode>("farmer");
  const [enabled, setEnabled] = useState<Set<string>>(() =>
    new Set([...PARAMS.filter(p => p.defaultOn).map(p => p.id), ...GIS_PARAMS.filter((_, i) => i < 4).map(p => p.id)])
  );
  const [showSheet, setShowSheet] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<Message[]>(CHAT_INIT);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const toggle = (id: string) => setEnabled(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const handleAuth = (user: { name: string, email: string, token: string, exp: number }) => { setAuthUser(user); if (!farms.length) setFarms(INIT_FARMS); };
  const addFarm = (f: Farm) => { setFarms(p => [...p, f]); setSelectedFarm(f); };
  const deleteFarm = (id: string) => setFarms(p => { const next = p.filter(f => f.id !== id); if (selectedFarm.id === id && next.length) setSelectedFarm(next[0]); return next; });
  const alertCount = ALERTS.filter(a => !dismissed.has(a.id)).length;

  if (!authUser) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#E8E2D6" }}>
      <div className="w-[390px] h-[844px] rounded-[44px] overflow-hidden flex flex-col shadow-2xl" style={{ background: C.bg, boxShadow: "0 32px 72px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.08)" }}>
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[126px] h-[37px] rounded-full z-50 pointer-events-none" style={{ background: "#1a1a1a" }} />
        <StatusBar />
        <div className="flex-1 min-h-0 overflow-hidden"><AuthScreen onAuth={handleAuth} /></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#E8E2D6" }}>
      <div className="relative w-[390px] h-[844px] rounded-[44px] overflow-hidden flex flex-col shadow-2xl" style={{ background: C.bg, boxShadow: "0 32px 72px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.08)" }}>
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[126px] h-[37px] rounded-full z-50 flex items-center justify-center gap-2.5 pointer-events-none" style={{ background: "#1a1a1a" }}>
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#2a2a2a" }} />
          <div className="w-2 h-2 rounded-full" style={{ background: "#222", boxShadow: "inset 0 0 0 0.5px #3a3a3a" }} />
        </div>
        <StatusBar />

        <div className="flex-1 min-h-0 overflow-hidden relative">
          {screen === "home" && <HomeScreen farms={farms} userName={authUser.name} onSelect={f => setSelectedFarm(f)} onAdd={addFarm} onDelete={deleteFarm} setScreen={setScreen} />}
          {screen === "map" && <FarmMapScreen farm={selectedFarm} onBack={() => setScreen("home")} />}
          {screen === "dash" && <DashScreen farm={selectedFarm} mode={dashMode} setMode={setDashMode} enabled={enabled} toggle={toggle} setShowSheet={setShowSheet} />}
          {screen === "gps" && <GPSScreen farm={selectedFarm} />}
          {screen === "ai" && <AIScreen messages={messages} setMessages={setMessages} input={chatInput} setInput={setChatInput} farm={selectedFarm} />}
          {screen === "more" && <MoreScreen alerts={ALERTS} dismissed={dismissed} onDismiss={id => setDismissed(p => new Set([...p, id]))} onSignOut={() => setAuthUser(null)} farm={selectedFarm} />}
          {showSheet && <LayerSheet enabled={enabled} toggle={toggle} onClose={() => setShowSheet(false)} />}
        </div>

        <BottomNav screen={screen} setScreen={setScreen} alertCount={alertCount} />
      </div>
    </div>
  );
}
