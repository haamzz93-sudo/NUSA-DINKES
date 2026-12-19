"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { MapPin, Users, Activity, HeartPulse, ShieldCheck, Stethoscope, Layers, Box, Map } from "lucide-react";
import dynamic from "next/dynamic";
import { fetchApi } from "@/lib/api";
import type { GeoFeature, RegionProperties } from "./JiwanLeafletInner";
import Madiun3DMap from "./Madiun3DMap";

const JiwanLeafletInner = dynamic(() => import("./JiwanLeafletInner"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#e7e9eb]/60 dark:bg-zinc-900/30 text-xs text-[#e03153] dark:text-green-300">
      Memuat Peta Spasial Kab. Madiun...
    </div>
  ),
});

export default function JiwanMap() {
  const { resolvedTheme } = useTheme();
  const [mapScope, setMapScope] = useState<"madiun" | "jiwan">("madiun");
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [madiunFeatures, setMadiunFeatures] = useState<GeoFeature[]>([]);
  const [jiwanFeatures, setJiwanFeatures] = useState<GeoFeature[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<"dm" | "ht" | "tbc" | "screened">("dm");
  const [selectedRegion, setSelectedRegion] = useState<RegionProperties | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const loadAllMaps = async () => {
      // 1. Load Real 15-Kecamatan Kab. Madiun GeoJSON + live TBC counts
      try {
        const [kecRes, tbcApi] = await Promise.all([
          fetch("/data/madiun_kecamatan_geojson.json").then((r) => r.json()),
          fetchApi<{ by_kecamatan?: Array<{ kecamatan: string; suspect_count: number }> }>("/tbc"),
        ]);

        if (kecRes?.features) {
          const tbcMap: Record<string, number> = {};
          (tbcApi?.by_kecamatan || []).forEach((row) => {
            tbcMap[row.kecamatan.toLowerCase()] = Number(row.suspect_count || 0);
          });

          const merged: GeoFeature[] = kecRes.features.map((f: GeoFeature) => {
            const kName = f.properties.name.toLowerCase();
            const liveTbc = tbcMap[kName] ?? 0;
            return {
              ...f,
              properties: {
                ...f.properties,
                tbc_cases: Math.max(f.properties.tbc_cases ?? 0, liveTbc),
              },
            };
          });
          setMadiunFeatures(merged);
          const jiwan = merged.find((f) => f.properties.name.toLowerCase() === "jiwan");
          setSelectedRegion((prev) => prev ?? (jiwan ? jiwan.properties : merged[0].properties));
        }
      } catch (e) {
        console.error("Failed loading Kab Madiun GeoJSON", e);
      }

      // 2. Load 14-Desa Jiwan from Laravel API or fallback
      const apiData = await fetchApi<{ features: GeoFeature[] }>("/gis/jiwan-choropleth");
      if (apiData?.features?.length) {
        setJiwanFeatures(apiData.features);
      } else {
        fetch("/data/jiwan_health_geojson.json")
          .then((r) => r.json())
          .then((d) => d?.features && setJiwanFeatures(d.features))
          .catch(() => {});
      }
    };

    loadAllMaps();
  }, []);

  const activeFeatures = mapScope === "madiun" ? madiunFeatures : jiwanFeatures;
  const jiwanBoundary = madiunFeatures.find((f) => f.properties.name.toLowerCase() === "jiwan") ?? null;

  const handleSwitchScope = (scope: "madiun" | "jiwan") => {
    setMapScope(scope);
    const targetList = scope === "madiun" ? madiunFeatures : jiwanFeatures;
    if (targetList.length > 0) {
      setSelectedRegion(targetList[0].properties);
    }
  };

  if (!mounted) {
    return (
      <div className="w-full h-[450px] sm:h-[560px] rounded-2xl bg-[#e7e9eb]/60 dark:bg-zinc-900/20 animate-pulse flex items-center justify-center text-[#e03153] dark:text-green-300 text-xs">
        Memuat Peta GIS Kabupaten Madiun...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative isolate w-full rounded-2xl overflow-hidden border border-[#b8bcb3] dark:border-zinc-700/60 shadow-xl bg-slate-900">
        {/* Top-Left Scope & Indicator Controls */}
        <div className="absolute top-3 left-3 right-3 md:right-auto z-[1000] flex flex-col gap-2">
          {/* Level Selector: Kab. Madiun (15 Kec) vs Kec. Jiwan (14 Desa) */}
          <div className="flex flex-wrap items-center gap-1.5 liquid-glass p-1.5 rounded-2xl shadow-md w-fit">
            <span className="text-[10px] font-bold px-2 text-[#171717] dark:text-[#e7e9eb] flex items-center gap-1">
              <Layers className="w-3 h-3" /> Wilayah:
            </span>
            <button
              onClick={() => handleSwitchScope("madiun")}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                mapScope === "madiun"
                  ? "bg-[#e03153] text-white shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-sky-950/50"
              }`}
            >
              Kab. Madiun (15 Kec.)
            </button>
            <button
              onClick={() => handleSwitchScope("jiwan")}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                mapScope === "jiwan"
                  ? "bg-[#e03153] text-white shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-sky-950/50"
              }`}
            >
              Kec. Jiwan (14 Desa)
            </button>
            <span className="h-4 w-px bg-slate-300 dark:bg-zinc-700 mx-0.5" />
            <button
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                viewMode === "3d"
                  ? "bg-[#171717] text-white shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70"
              }`}
            >
              <Box className="w-3 h-3 text-[#e03153]" />
              <span>3D</span>
            </button>
            <button
              onClick={() => setViewMode("2d")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                viewMode === "2d"
                  ? "bg-[#171717] text-white shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70"
              }`}
            >
              <Map className="w-3 h-3" />
              <span>2D</span>
            </button>
          </div>

          {/* Metric Selector */}
          <div className="flex flex-wrap gap-1.5 liquid-glass p-1.5 rounded-2xl shadow-md w-fit">
            <button
              onClick={() => setSelectedMetric("dm")}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                selectedMetric === "dm"
                  ? "bg-[#e03153] text-white shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-sky-950/40"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Diabetes (DM)</span>
            </button>
            <button
              onClick={() => setSelectedMetric("ht")}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                selectedMetric === "ht"
                  ? "bg-amber-500 text-white font-bold shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-sky-950/40"
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Hipertensi</span>
            </button>
            <button
              onClick={() => setSelectedMetric("tbc")}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                selectedMetric === "tbc"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-sky-950/40"
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>TBC Paru</span>
            </button>
            <button
              onClick={() => setSelectedMetric("screened")}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                selectedMetric === "screened"
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-700 dark:text-slate-300 hover:bg-[#e7e9eb]/70 dark:hover:bg-sky-950/40"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Skrining CKG</span>
            </button>
          </div>
        </div>

        {/* Bottom-Left Legend */}
        <div className="absolute bottom-3 left-3 z-[1000] liquid-glass p-2.5 sm:p-3 rounded-2xl text-[10px] sm:text-[11px] shadow-lg">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">
            Legenda ({mapScope === "madiun" ? "Poligon Kab. Madiun" : "Titik Klaster 14 Desa"})
          </p>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-600" />
            <span className="text-slate-700 dark:text-slate-300">Prioritas Tinggi (Merah)</span>
          </div>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-slate-700 dark:text-slate-300">Waspada (Kuning)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            <span className="text-slate-700 dark:text-slate-300">Terkendali (Biru)</span>
          </div>
        </div>

        {/* Desktop Floating Detail Card */}
        {selectedRegion && (
          <div className="hidden md:block absolute top-3 right-3 z-[1000] w-80 liquid-glass p-4 rounded-2xl shadow-xl text-slate-900 dark:text-slate-100 border border-green-600/20">
            <RegionDetailCard region={selectedRegion} mapScope={mapScope} />
          </div>
        )}

        {/* Map Container (3D Extruded Three.js or 2D Leaflet) */}
        <div className="w-full h-[450px] sm:h-[560px]">
          {viewMode === "3d" ? (
            <Madiun3DMap
              mapScope={mapScope}
              features={activeFeatures}
              selectedMetric={selectedMetric}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              isDark={resolvedTheme === "dark"}
            />
          ) : (
            <JiwanLeafletInner
              mapScope={mapScope}
              features={activeFeatures}
              jiwanBoundary={jiwanBoundary}
              selectedMetric={selectedMetric}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              isDark={resolvedTheme === "dark"}
            />
          )}
        </div>
      </div>

      {/* Mobile Stacked Detail Card */}
      {selectedRegion && (
        <div className="md:hidden liquid-glass p-4 rounded-2xl shadow-sm border border-green-600/20">
          <RegionDetailCard region={selectedRegion} mapScope={mapScope} />
        </div>
      )}
    </div>
  );
}

function RegionDetailCard({
  region,
  mapScope,
}: {
  region: RegionProperties;
  mapScope: "madiun" | "jiwan";
}) {
  const dm = region.dm_cases ?? region.total_dm_cases ?? 0;
  const ht = region.ht_cases ?? region.total_ht_cases ?? 0;
  const tbc = region.tbc_cases ?? 0;
  const scr = region.screened ?? region.total_screened ?? 0;

  return (
    <>
      <div className="flex items-start justify-between border-b border-slate-200/70 dark:border-slate-700/70 pb-2 mb-3">
        <div>
          <span className="text-[10px] uppercase font-bold text-[#e03153] dark:text-[#e03153] tracking-wider">
            {mapScope === "madiun" ? "Kecamatan Kab. Madiun" : "Desa Puskesmas Jiwan"}
          </span>
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-green-600 dark:text-[#e03153]" />
            {mapScope === "madiun" ? `Kec. ${region.name}` : `Desa ${region.name}`}
          </h3>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-yellow-100 text-yellow-900 dark:bg-yellow-900/40 dark:text-white/90">
          {scr.toLocaleString("id-ID")} CKG
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs mb-3">
        <div className="p-2 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/40 border border-slate-200/60 dark:border-slate-700/50">
          <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Diabetes</span>
          <span className="text-base font-bold text-[#171717] dark:text-green-300 font-mono">{dm}</span>
        </div>
        <div className="p-2 rounded-xl bg-yellow-50/80 dark:bg-yellow-950/30 border border-yellow-200/70 dark:border-yellow-800/40">
          <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Hipertensi</span>
          <span className="text-base font-bold text-yellow-700 dark:text-[#e03153] font-mono">{ht}</span>
        </div>
        <div className="p-2 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/40">
          <span className="text-slate-500 dark:text-slate-400 block text-[10px]">TBC/Suspek</span>
          <span className="text-base font-bold text-rose-600 dark:text-rose-400 font-mono">{tbc}</span>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[#e7e9eb]/70 dark:bg-zinc-900/30 border border-slate-200/60 dark:border-slate-700/40 text-[11px]">
        <div className="flex items-center gap-1.5 text-[#171717] dark:text-white/90 font-semibold mb-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Rekomendasi Dinas Kesehatan</span>
        </div>
        <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px]">
          {tbc >= 1 || dm >= 10
            ? `Prioritas intervensi: Optimalkan pelacakan kontak TBC (Klaster 4) dan prolanis PTM di ${region.name}.`
            : `Pantau cakupan skrining CKG & aktifkan skrining TBC mobile di wilayah ${region.name}.`}
        </p>
      </div>
    </>
  );
}
