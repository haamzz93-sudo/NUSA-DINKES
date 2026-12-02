"use client";

import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import type { Layer, PathOptions } from "leaflet";

export interface RegionProperties {
  name: string;
  regency?: string;
  screened?: number;
  dm_cases?: number;
  ht_cases?: number;
  tbc_cases?: number;
  // Village-level fields
  total_dm_cases?: number;
  total_ht_cases?: number;
  total_screened?: number;
  dewasa_dm_cases?: number;
  dewasa_dm_history?: number;
  lansia_dm_cases?: number;
  lansia_dm_history?: number;
  dewasa_ht_cases?: number;
  lansia_ht_cases?: number;
}

export interface GeoFeature {
  type: "Feature";
  properties: RegionProperties;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
}

interface JiwanLeafletInnerProps {
  mapScope: "madiun" | "jiwan";
  features: GeoFeature[];
  selectedMetric: "dm" | "ht" | "tbc" | "screened";
  selectedRegion: RegionProperties | null;
  onSelectRegion: (p: RegionProperties) => void;
  isDark: boolean;
}

export default function JiwanLeafletInner({
  mapScope,
  features,
  selectedMetric,
  selectedRegion,
  onSelectRegion,
  isDark,
}: JiwanLeafletInnerProps) {
  const getMetricValue = (p: RegionProperties) => {
    if (selectedMetric === "dm") return p.dm_cases ?? p.total_dm_cases ?? 0;
    if (selectedMetric === "ht") return p.ht_cases ?? p.total_ht_cases ?? 0;
    if (selectedMetric === "tbc") return p.tbc_cases ?? 0;
    return p.screened ?? p.total_screened ?? 0;
  };

  const getColor = (p: RegionProperties) => {
    const val = getMetricValue(p);
    if (selectedMetric === "screened") {
      if (val >= 1000) return "#15803d"; // Hijau Tua
      if (val >= 100) return "#22c55e";  // Hijau
      if (val > 0) return "#eab308";     // Kuning
      return "#cbd5e1";
    }
    if (selectedMetric === "tbc") {
      if (val >= 3) return "#dc2626";    // Merah
      if (val >= 1) return "#eab308";    // Kuning
      return "#16a34a";                  // Hijau Aman
    }
    if (val >= 15) return "#dc2626";     // Merah Prioritas
    if (val >= 3) return "#eab308";      // Kuning Waspada
    if (val > 0) return "#16a34a";       // Hijau Terkendali
    return "#22c55e";
  };

  const center: [number, number] = mapScope === "madiun" ? [-7.605, 111.615] : [-7.6042, 111.4925];
  const zoom = mapScope === "madiun" ? 11 : 13;

  return (
    <MapContainer
      key={`${mapScope}-${features.length}`}
      center={center}
      zoom={zoom}
      scrollWheelZoom={true}
      className="w-full h-full z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
        url={
          isDark
            ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        }
      />

      {features.length > 0 && (
        <GeoJSON
          key={`${mapScope}-${selectedMetric}-${selectedRegion?.name ?? "none"}`}
          data={{ type: "FeatureCollection", features } as GeoJSON.GeoJsonObject}
          style={(feature) => {
            const props = (feature?.properties || {}) as RegionProperties;
            const fillColor = getColor(props);
            const isSelected = selectedRegion?.name === props.name;
            const style: PathOptions = {
              fillColor,
              fillOpacity: isSelected ? 0.78 : 0.52,
              color: isSelected ? "#facc15" : "#15803d",
              weight: isSelected ? 3 : 1.5,
            };
            return style;
          }}
          onEachFeature={(feature, layer: Layer) => {
            const props = feature.properties as RegionProperties;
            const dm = props.dm_cases ?? props.total_dm_cases ?? 0;
            const ht = props.ht_cases ?? props.total_ht_cases ?? 0;
            const tbc = props.tbc_cases ?? 0;
            const scr = props.screened ?? props.total_screened ?? 0;
            const labelPrefix = mapScope === "madiun" ? "Kec." : "Desa";

            layer.bindTooltip(
              `<div style="font-size:11px;line-height:1.4">
                <strong>${labelPrefix} ${props.name}</strong><br/>
                DM: ${dm} | HT: ${ht} | TBC: ${tbc}<br/>
                Skrining: ${scr.toLocaleString("id-ID")}
              </div>`,
              { sticky: true }
            );

            layer.on({
              click: () => onSelectRegion(props),
            });
          }}
        />
      )}
    </MapContainer>
  );
}
