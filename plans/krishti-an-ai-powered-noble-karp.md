# Krishti — Mobile Agriculture AI App

## Context

The user wants a **mobile-first** React UI for Krishti, an AI-powered satellite agriculture assistant. The previous Framer build was a desktop web app; this must feel like an actual mobile application rendered in a phone frame. The deliverable is the complete interactive UI — satellite data fetching, NDVI computation, and AI inference are mocked with realistic static data (those require a backend). All screens must be navigable, toggles must work, and the three view modes (Farmer / Smart / Advanced GIS) must be functional.

---

## Aesthetic Decision

**Stance:** Data-dense + earthy mobile. Rich dark-forest-green base (`#0d2b1d`) with warm ochre accents (`#e8a020`) and cream text. Pulls from the user's "green + earthy" requirement while the data-dense tradition handles the metric-heavy Advanced GIS panel. Body: **Plus Jakarta Sans** (clean, approachable, excellent at small sizes). Display labels: **DM Mono** for raw index values and status codes in GIS mode.

**Token updates** in `theme.css`:
- `--background`: `#0d2b1d` (deep forest)
- `--foreground`: `#f2edd8` (warm cream)
- `--card`: `#163d28` (elevated surface)
- `--primary`: `#e8a020` (ochre — CTAs, active toggles)
- `--accent`: `#4caf7a` (leaf green — healthy status)
- `--muted`: `#1f4a31`
- `--muted-foreground`: `#8aab97`
- `--border`: `rgba(255,255,255,0.08)`

---

## Architecture: Phone Shell + Screen Router

The app renders inside a `390×844px` mobile phone shell centered on the canvas. A bottom tab bar navigates between 6 screens using React `useState`. No `react-router` needed — screen switching is internal state.

### Screens (tabs)
| Tab | Icon | Screen |
|-----|------|--------|
| Home | `Home` | Farm selector (draw polygon, GPS, search, coordinates) |
| Dashboard | `LayoutDashboard` | Overview strip + mode switcher + parameter cards |
| Weather | `CloudSun` | Current conditions + 7-day forecast |
| AI Chat | `Bot` | Krishti AI assistant chat interface |
| Analytics | `TrendingUp` | NDVI/EVI trend charts + historical comparison |
| Alerts | `Bell` | Auto-generated alert list |

---

## Screen Designs

### 1. Home Screen
- Welcome header: "Namaste, Akshit 🌾"
- Active farms list (tappable pills): "North Field — 3.2 ha"
- Action row: `+ Draw Polygon` | `📍 GPS` | `🔍 Search Village` | `⌨ Coordinates`
- Satellite status badge: "Sentinel-2 · Updated Yesterday"
- Tapping a farm navigates to Dashboard

### 2. Dashboard Screen
Three sub-modes toggled by a pill switcher at top:
- **🌾 Farmer** | **📊 Smart** | **🛰 GIS**

**Overview strip** (always visible):
- Overall Health 92% · Today's Risk: Low · Crop Stage: Flowering · Area: 3.2 ha

**Farmer Mode cards** (2-column grid, toggleable):
Each card: emoji icon + parameter name + plain status + recommendation  
Parameters: Crop Health · Water Stress · Soil Moisture · Temperature · Humidity · Rain Forecast · Biomass · Yield · Pest Risk · Disease Risk · Weed Detection · Flood Risk · Drought Risk

**Smart Mode cards** (same cards, adds one supporting metric below status):
Example: Crop Health → Excellent | NDVI: 0.84 | ↑ Trend

**Advanced GIS Mode** (list of toggle rows):
Each row: toggle switch + index name + raw value + status chip + one-line suggestion  
All 20+ parameters: NDVI, GNDVI, NDWI, SAVI, EVI, MSAVI, LAI, FAPAR, LST, SAR, DEM, Slope, Aspect, Soil Moisture, Canopy Temp, Biomass, Vegetation Fraction, Pest Risk, Disease Risk, Weed Index, Flood Risk, Drought Index  
Some toggles default off (EVI, MSAVI, SAR, DEM, Slope, Aspect, FAPAR)

**Parameter toggle panel** (floating bottom sheet accessible from dashboard):
Master list of all parameters with on/off toggles — controls which cards show in Farmer/Smart mode

### 3. Weather Screen
- Current: temp, humidity, wind, UV index, solar radiation
- Growing Degree Days (GDD), Evapotranspiration, Frost Risk, Heat Stress
- 7-day forecast row (scrollable horizontally): icon + day + high/low + rain %
- Data source: "Open-Meteo · Updated 6:00 AM"

### 4. AI Assistant Screen
- Chat bubbles (farmer question → AI structured reply)
- Pre-loaded example: farmer asks "My crop looks yellow" → AI shows structured diagnosis with cause chips and suggested action
- Language selector pill: EN / हिं / తె
- Voice mic button
- Text input bar at bottom

### 5. Analytics Screen
- NDVI Trend line chart (recharts `LineChart`) with period selector: 30D / 90D / 1Y
- Comparison toggle: Today vs Last Week vs Last Year vs Best Year vs Average
- Farm Timeline slider — moves through months, status updates
- Biomass trend bar chart

### 6. Alerts Screen
- Alert list with severity color coding (red/amber/green)
- Each alert: icon + title + description + time ago
- Dismiss gesture (tap X)
- Mock alerts: water stress, heavy rainfall, heat stress, biomass drop

---

## Parameter Toggle System

`const [enabledParams, setEnabledParams] = useState(defaultEnabled)` — a `Set<string>` of active parameter IDs. The toggle in GIS mode and the bottom sheet both write to this same state. Dashboard cards filter by `enabledParams`.

---

## Mock Data

Realistic static data for:
- Farm: "North Field", Guntur District, AP, India. 3.2 ha, Paddy crop, Flowering stage.
- NDVI: 0.84, NDWI: -0.19, SAVI: 0.68, EVI: 0.71, LST: 34.2°C
- Weather: 36°C, 61% humidity, 12 km/h wind, 0 mm rain today, next rain Fri
- Alerts: 3 active (Water Stress increasing, Heavy rain Friday, Heat stress tomorrow)
- AI response pre-scripted with realistic satellite-data interpretation

---

## Files to Modify

| File | Change |
|------|--------|
| `src/styles/fonts.css` | Add Plus Jakarta Sans + DM Mono from Google Fonts |
| `src/styles/theme.css` | Update `:root` tokens to dark forest green palette |
| `src/app/App.tsx` | Full mobile app implementation (~800-1000 lines) |

---

## Key Implementation Details

- Phone shell: `w-[390px] h-[844px]` fixed, centered, `overflow-hidden`, `rounded-[44px]`, thin border for bezel effect
- All screens: `flex flex-col h-full overflow-y-auto` within the shell
- Bottom tab bar: fixed at bottom of shell, 6 icons with active indicator
- Smooth screen transitions via CSS `transition-opacity` on active screen
- Charts: recharts `LineChart` + `BarChart` with green/ochre palette
- Status chips: `🟢 Excellent` `🟡 Moderate` `🔴 Poor` `⚠️ Alert`
- Toggle switch: custom CSS pill component using `useState`, green when on, muted when off
- Bottom sheet for parameter manager: slides up from bottom, `transform translate-y`

---

## Verification

1. All 6 tabs navigate correctly
2. Three mode switcher (Farmer/Smart/GIS) changes card content
3. Individual parameter toggles in GIS mode update the enabled set
4. Parameter bottom sheet shows all 20+ params with toggleable switches
5. Recharts line chart renders with 30D/90D/1Y data
6. AI chat shows pre-loaded conversation; input bar is interactive
7. Alerts show with correct color coding; dismiss works
8. Dark green palette is consistent across all screens
9. Typography: Plus Jakarta Sans for body, DM Mono for raw values
10. Phone shell is centered and scrollable on wide viewports
