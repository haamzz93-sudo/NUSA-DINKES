"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { GeoJsonObject } from "geojson";

export interface RegionProperties {
  name: string;
  regency?: string;
  screened?: number;
  dm_cases?: number;
  ht_cases?: number;
  tbc_cases?: number;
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
  properties: RegionProperties & { lat?: number; lng?: number };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
}

interface JiwanLeafletInnerProps {
  mapScope: "madiun" | "jiwan";
  features: GeoFeature[];
  jiwanBoundary?: GeoFeature | null;
  selectedMetric: "dm" | "ht" | "tbc" | "screened";
  selectedRegion: RegionProperties | null;
  onSelectRegion: (p: RegionProperties) => void;
  isDark: boolean;
}

export default function JiwanLeafletInner({
  mapScope,
  features,
  jiwanBoundary,
  selectedMetric,
  selectedRegion,
  onSelectRegion,
  isDark,
}: JiwanLeafletInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const onSelectRef = useRef(onSelectRegion);
  onSelectRef.current = onSelectRegion;

  // 1. Initialize Leaflet Map cleanly once per mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Guard against React 19 StrictMode / Fast Refresh leftover _leaflet_id
    const leafletEl = el as HTMLDivElement & { _leaflet_id?: number };
    if (leafletEl._leaflet_id) {
      delete leafletEl._leaflet_id;
    }

    const map = L.map(el, {
      center: [-7.605, 111.615],
      zoom: 11,
      scrollWheelZoom: true,
      zoomControl: false,
    });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    mapRef.current = map;

    return () => {
      geoLayerRef.current = null;
      tileLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 2. Update TileLayer when theme changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    tileLayerRef.current = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
  }, [isDark]);

  // 3. Update map view when scope changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (mapScope === "madiun") {
      map.setView([-7.605, 111.615], 11);
    } else {
      map.setView([-7.6042, 111.4925], 13);
    }
  }, [mapScope]);

  // 4. Update GeoJSON layer when features, metric, or selection change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      map.removeLayer(geoLayerRef.current);
      geoLayerRef.current = null;
    }

    if (features.length === 0) return;

    const getMetricValue = (p: RegionProperties) => {
      if (selectedMetric === "dm") return p.dm_cases ?? p.total_dm_cases ?? 0;
      if (selectedMetric === "ht") return p.ht_cases ?? p.total_ht_cases ?? 0;
      if (selectedMetric === "tbc") return p.tbc_cases ?? 0;
      return p.screened ?? p.total_screened ?? 0;
    };

    const getColor = (p: RegionProperties) => {
      const val = getMetricValue(p);
      if (selectedMetric === "screened") {
        if (val >= 1000) return "#0369a1";
        if (val >= 100) return "#0ea5e9";
        if (val > 0) return "#38bdf8";
        return "#cbd5e1";
      }
      if (selectedMetric === "tbc") {
        if (val >= 3) return "#e11d48";
        if (val >= 1) return "#f59e0b";
        return "#0ea5e9";
      }
      if (val >= 15) return "#e11d48";
      if (val >= 3) return "#f59e0b";
      if (val > 0) return "#0ea5e9";
      return "#7dd3fc";
    };

    const collection = {
      type: "FeatureCollection",
      features,
    } as GeoJsonObject;

    if (mapScope === "jiwan") {
      const layerGroup = L.layerGroup();
      let boundaryLayer: L.GeoJSON | null = null;

      // 1. Draw official Kecamatan Jiwan boundary line from kecamatan.zip
      if (jiwanBoundary) {
        boundaryLayer = L.geoJSON(jiwanBoundary as GeoJsonObject, {
          style: {
            color: "#0284c7",
            weight: 3,
            dashArray: "6 4",
            fillColor: "#38bdf8",
            fillOpacity: 0.12,
          },
        });
        boundaryLayer.addTo(layerGroup);
      }

      // 2. Draw 14 village proportional markers with permanent readable labels
      features.forEach((feat) => {
        const props = feat.properties;
        const val = getMetricValue(props);
        const fillColor = getColor(props);
        const isSelected = selectedRegion?.name === props.name;
        const lat = props.lat ?? -7.6042;
        const lng = props.lng ?? 111.4925;
        const radius = Math.min(24, Math.max(9, 9 + Math.sqrt(val) * 2));

        const circle = L.circleMarker([lat, lng], {
          radius,
          fillColor,
          fillOpacity: isSelected ? 0.92 : 0.82,
          color: isSelected ? "#0f172a" : "#ffffff",
          weight: isSelected ? 3 : 2,
        });

        circle.bindTooltip(`${props.name} (${val})`, {
          permanent: true,
          direction: "bottom",
          offset: [0, 6],
          className: "village-label",
        });

        circle.on("click", () => {
          onSelectRef.current(props);
        });

        circle.addTo(layerGroup);
      });

      geoLayerRef.current = layerGroup.addTo(map) as unknown as L.GeoJSON;
      if (boundaryLayer && boundaryLayer.getBounds().isValid()) {
        map.fitBounds(boundaryLayer.getBounds(), { padding: [30, 30], animate: false });
      }
      return;
    }

    geoLayerRef.current = L.geoJSON(collection, {
      style: (feature) => {
        const props = (feature?.properties || {}) as RegionProperties;
        const fillColor = getColor(props);
        const isSelected = selectedRegion?.name === props.name;
        return {
          fillColor,
          fillOpacity: isSelected ? 0.72 : 0.45,
          color: isSelected ? "#0369a1" : "#0284c7",
          weight: isSelected ? 3 : 1.5,
        };
      },
      onEachFeature: (feature, layer) => {
        const props = feature.properties as RegionProperties;
        const dm = props.dm_cases ?? props.total_dm_cases ?? 0;
        const ht = props.ht_cases ?? props.total_ht_cases ?? 0;
        const tbc = props.tbc_cases ?? 0;
        const scr = props.screened ?? props.total_screened ?? 0;

        layer.bindTooltip(
          `<div style="font-size:11px;line-height:1.4">
            <strong>Kec. ${props.name}</strong><br/>
            DM: ${dm} | HT: ${ht} | TBC: ${tbc}<br/>
            Skrining: ${scr.toLocaleString("id-ID")}
          </div>`,
          { sticky: true }
        );

        layer.on("click", () => {
          onSelectRef.current(props);
        });
      },
    }).addTo(map);

    const bounds = geoLayerRef.current.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [24, 24], animate: false });
    }
  }, [features, jiwanBoundary, mapScope, selectedMetric, selectedRegion]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
}
