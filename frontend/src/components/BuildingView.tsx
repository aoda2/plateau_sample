"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { GeoJsonLayer } from "@deck.gl/layers";
import type { PickingInfo } from "@deck.gl/core";
import { BuildingData, BuildingFeature, BuildingTooltipInfo } from "@/types/building";
import { INITIAL_VIEW_STATE } from "@/lib/constants";
import "mapbox-gl/dist/mapbox-gl.css";

interface BuildingViewProps {
  data: BuildingData | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  roadData: any | null;
  showRoads: boolean;
  mapboxStyle: string;
  pitch?: number;
  isActive: boolean;
  onTooltip: (info: BuildingTooltipInfo | null) => void;
}

function heightToColor(
  height: number,
  maxHeight: number
): [number, number, number, number] {
  const t = Math.min(1, height / maxHeight);
  if (t < 0.25) {
    const s = t / 0.25;
    return [30, Math.floor(120 + 60 * s), Math.floor(200 + 20 * s), 220];
  } else if (t < 0.5) {
    const s = (t - 0.25) / 0.25;
    return [Math.floor(30 + 170 * s), Math.floor(180 - 40 * s), Math.floor(220 - 160 * s), 220];
  } else if (t < 0.75) {
    const s = (t - 0.5) / 0.25;
    return [Math.floor(200 + 50 * s), Math.floor(140 - 80 * s), Math.floor(60 - 40 * s), 220];
  } else {
    const s = (t - 0.75) / 0.25;
    return [250, Math.floor(60 - 40 * s), 20, 220];
  }
}

export default function BuildingView({
  data,
  roadData,
  showRoads,
  mapboxStyle,
  pitch,
  isActive,
  onTooltip,
}: BuildingViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const overlayRef = useRef<MapboxOverlay | null>(null);

  // Map 初期化
  useEffect(() => {
    if (!containerRef.current) return;

    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token) {
      console.error("NEXT_PUBLIC_MAPBOX_TOKEN が設定されていません");
      return;
    }

    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: mapboxStyle,
      center: [INITIAL_VIEW_STATE.longitude, INITIAL_VIEW_STATE.latitude],
      zoom: INITIAL_VIEW_STATE.zoom,
      pitch: pitch ?? INITIAL_VIEW_STATE.pitch,
      bearing: INITIAL_VIEW_STATE.bearing,
      antialias: true,
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");
    map.addControl(new mapboxgl.ScaleControl({ unit: "metric" }), "bottom-left");

    const overlay = new MapboxOverlay({ layers: [] });
    map.addControl(overlay);

    mapRef.current = map;
    overlayRef.current = overlay;

    return () => {
      overlay.finalize();
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // スタイル・ピッチ変更
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyStyle = () => {
      try {
        const currentStyle = map.getStyle();
        if (currentStyle?.sprite !== mapboxStyle) {
          map.setStyle(mapboxStyle);
        }
      } catch {
        map.setStyle(mapboxStyle);
      }
      map.easeTo({ pitch: pitch ?? INITIAL_VIEW_STATE.pitch, duration: 600 });
    };

    if (map.isStyleLoaded()) {
      applyStyle();
    } else {
      map.once("load", applyStyle);
    }
  }, [mapboxStyle, pitch]);

  // タブがアクティブになったとき map.resize() でキャンバスを正しいサイズに更新
  useEffect(() => {
    if (!isActive) return;
    const map = mapRef.current;
    if (!map) return;
    const id = requestAnimationFrame(() => map.resize());
    return () => cancelAnimationFrame(id);
  }, [isActive]);

  // レイヤー更新（建物 + 道路）
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    const layers = [];

    // 道路レイヤー（建物の下に描画）
    if (showRoads && roadData) {
      layers.push(
        new GeoJsonLayer({
          id: "plateau-roads",
          data: roadData,
          stroked: true,
          filled: true,
          getFillColor: [180, 160, 120, 180],
          getLineColor: [140, 120, 80, 200],
          lineWidthMinPixels: 0.5,
          pickable: false,
        })
      );
    }

    // 建物レイヤー
    if (data) {
      const maxH = data.metadata.bounds.maxHeight;
      layers.push(
        new GeoJsonLayer<BuildingFeature>({
          id: "plateau-buildings",
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          data: data as any,
          extruded: true,
          wireframe: false,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          getElevation: (f: any) => (f as BuildingFeature).properties.height,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          getFillColor: (f: any) =>
            heightToColor((f as BuildingFeature).properties.height, maxH),
          getLineColor: [255, 255, 255, 40],
          lineWidthMinPixels: 0.5,
          pickable: true,
          onHover: ({ object, x, y }: PickingInfo) => {
            const feat = object as BuildingFeature | null;
            if (feat) {
              onTooltip({
                x,
                y,
                buildingId: String(feat.id ?? ""),
                height: feat.properties.height,
                usage: feat.properties.usage,
              });
            } else {
              onTooltip(null);
            }
          },
        })
      );
    }

    overlay.setProps({ layers });
  }, [data, roadData, showRoads, onTooltip]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}
