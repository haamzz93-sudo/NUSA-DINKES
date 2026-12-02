# NUSA Health AI Design System & UI/UX Specification
> **Anti-"AI Slop" Design Guidelines: Enterprise Clinical Ergonomics, Dual-Theme (Dark/Light), Liquid Glass Accents, and Geospatial Visualization**

---

## 1. The "Anti-AI Slop" Manifesto for Clinical Software

Most generic "AI-generated" UI templates (often referred to as *AI Slop*) suffer from catastrophic usability failures in real clinical settings:
- ❌ **Low Information Density**: Giant empty cards with tiny numbers and massive useless padding.
- ❌ **Low Contrast & Illegible Text**: Grey text on pastel backgrounds failing WCAG standards.
- ❌ **Tacky Glassmorphism**: Over-blurred backgrounds (blur > 30px) causing visual noise, GPU lag, and unreadable clinical data.
- ❌ **Fictional Neon Gradients**: Purple/pink glowing orbs that destroy clinical credibility before hospital directors, Puskesmas doctors, and Ministry of Health officials.

### The NUSA Standard:
- ✅ **Clinical Ergonomics**: Designed for nurses and doctors who stare at screens for 8+ hours a day.
- ✅ **Data-Dense Tables & Visuals**: Prioritizes quick scanning of abnormal vitals (Blood Glucose, Blood Pressure, Lung Cancer risk).
- ✅ **WCAG 2.1 AAA Contrast**: Dark ink on clean surfaces; critical alerts in unmistakable medical red/amber.
- ✅ **Tactile "Liquid Glass"**: Ultra-refined, subtle glassmorphism used solely on floating map controls and modal headers, never obscuring data tables.

---

## 2. Color Palette & Token Architecture

### A. Light Mode (Default Clinical Day Shift)
* **Canvas Background**: `#F8FAFC` (Slate 50)
* **Surface / Cards**: `#FFFFFF` (Pure White) with `1px solid #E2E8F0` (Slate 200)
* **Primary Accent (Kemenkes Health Teal)**: `#0D9488` (Teal 600) | Hover: `#0F766E` (Teal 700)
* **Secondary Brand (Data/GIS Blue)**: `#0284C7` (Sky 600)
* **Primary Text (Heading/Data)**: `#0F172A` (Slate 900, High Contrast)
* **Muted Text**: `#475569` (Slate 600)
* **Clinical Alerts**:
  * Critical / High Risk: `#DC2626` (Red 600) | Surface: `#FEF2F2` (Red 50)
  * Warning / Prediabetes: `#D97706` (Amber 600) | Surface: `#FFFBEB` (Amber 50)
  * Controlled / Normal: `#16A34A` (Green 600) | Surface: `#F0FDF4` (Green 50)

### B. Dark Mode (Night Shift & Low-Light Clinical Operation)
* **Canvas Background**: `#090D16` (Deep Navy Obsidian)
* **Surface / Cards**: `#111827` (Gray 900) with `1px solid #1F2937` (Gray 800)
* **Primary Accent**: `#14B8A6` (Teal 500) | Glow: `rgba(20, 184, 166, 0.15)`
* **Primary Text**: `#F8FAFC` (Slate 50)
* **Muted Text**: `#94A3B8` (Slate 400)
* **Clinical Alerts**:
  * Critical: Text `#F87171` | Background: `rgba(239, 68, 68, 0.12)` | Border: `rgba(239, 68, 68, 0.3)`
  * Normal: Text `#4ADE80` | Background: `rgba(34, 197, 94, 0.12)`

---

## 3. The "Liquid Glass" (Refined Glassmorphism) Specification

Unlike tacky glassmorphism, NUSA uses **Liquid Glass** exclusively for:
1. Floating GIS map navigation pills and village layer selectors.
2. The KTP OCR scanner HUD overlay.
3. Top navigation bar on scroll.

### Tailwind CSS Recipe for Liquid Glass:
```tsx
// Liquid Glass Container
className="
  backdrop-blur-md bg-white/80 dark:bg-slate-900/75
  border border-slate-200/60 dark:border-slate-700/50
  shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.35)]
  rounded-2xl transition-all duration-200
"
```
* **Backdrop Blur**: `backdrop-blur-md` (8px to 12px max). Never exceed 16px to prevent rendering artifacts.
* **Border**: Subtle `1px` stroke with semi-transparent contrast to give edge refraction.

---

## 4. Typography Scale

* **Primary Font Family**: `Plus Jakarta Sans`, sans-serif (Geometric, modern Indonesian standard).
* **Data / Tabular Monospace Font**: `JetBrains Mono` or `Geist Mono` for NIK digits, lab values (mg/dL), and timestamps.

| Level | Size / Line Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| **Display** | 30px / 36px | Bold (700) | Executive Monev Totals |
| **H1** | 24px / 32px | SemiBold (600) | Screen / Module Title |
| **H2** | 18px / 24px | SemiBold (600) | Section Headers (GIS, OCR, List) |
| **Body Default**| 14px / 20px | Regular (400) | General Descriptions, Form Inputs |
| **Tabular Data**| 13px / 18px | Medium (500) | Patient Tables, NIK, Lab Results |
| **Caption / Tag**| 11px / 14px | Medium (500) | Status Pills, ICD-10 Badges |

---

## 5. Curated Open-Source GitHub Repositories for Reference

Here are the vetted, high-star open-source repositories to inspect before coding:

1. **[Medplum (FHIR-Native Healthcare Platform)](https://github.com/medplum/medplum)**
   * **Why Inspect**: The world standard for open-source FHIR apps. Look at their Patient Search, Observation Charting, and Encounter forms.
   * **Next.js Template**: [github.com/medplum/medplum-nextjs-demo](https://github.com/medplum/medplum-nextjs-demo)

2. **[OHC Network Care (Coronasafe Care EHR)](https://github.com/ohcnetwork/care_fe)**
   * **Why Inspect**: UN-recognized digital public good. Real clinical UI built with React + Tailwind for doctors and triage nurses. Zero AI-slop, 100% utility.

3. **[Adrian Hajdin Healthcare App](https://github.com/adrianhajdin/healthcare)**
   * **Why Inspect**: Top-rated Next.js 14 + Tailwind + Shadcn UI healthcare platform. Excellent dark mode implementation, clean patient registration, and appointment workflows.

4. **[Next Shadcn Dashboard Starter](https://github.com/Kiranism/next-shadcn-dashboard-starter)**
   * **Why Inspect**: ~6k stars. Cleanest App Router architecture with TanStack Data Tables, dark/light theme switching (`next-themes`), and modular cards.

5. **[Next.js Leaflet Starter (POI & GIS)](https://github.com/wellywahyudi/nextjs-leaflet-starter)**
   * **Why Inspect**: Modern Next.js App Router + Leaflet + Shadcn UI. Demonstrates GeoJSON polygon loading, clean layer controls, and dark-mode map tiles (CARTO Dark Matter).

---

## 6. Mobbin Design References (Real Production Mobile & Web Apps)

Inspect these benchmark apps on [Mobbin.com](https://mobbin.com) under the *Medical* and *Health* categories:
- **One Medical**: Clean patient profiles, appointment scheduling, and non-intrusive lab result cards.
- **Oscar Health**: High-contrast, card-based clinical summaries without visual bloat.
- **Ada Health**: World-class medical assessment flow and clean symptom indicators.
- **Epic MyChart**: Standard clinical data visualization and vital signs graphing.
