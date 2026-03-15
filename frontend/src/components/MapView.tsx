"use client";

import { useEffect, useRef, useMemo } from "react";
import mapboxgl from "mapbox-gl";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { PointCloudLayer } from "@deck.gl/layers";
import { COORDINATE_SYSTEM } from "@deck.gl/core";
import {
  ColorMode,
  PointCloudData,
  PointCloudPoint,
  TooltipInfo,
} from "@/types/pointCloud";
import { buildGetColor } from "@/lib/colorUtils";
import { INITIAL_VIEW_STATE } from "@/lib/constants";
import "mapbox-gl/dist/mapbox-gl.css";

interface MapViewProps {
  data: PointCloudData | null;
  colorMode: ColorMode;
  mapboxStyle: string;
  pitch?: number;
  isActive: boolean;
  onTooltip: (info: TooltipInfo | null) => void;
}

export default function MapView({
  data,
  colorMode,
  mapboxStyle,
  pitch,
  isActive,
  onTooltip,
}: MapViewProps) {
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

  // レイヤー更新
  const getColor = useMemo(
    () => (data ? buildGetColor(colorMode, data) : () => [200, 200, 200] as [number, number, number]),
    [colorMode, data]
  );

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    if (!data) {
      overlay.setProps({ layers: [] });
      return;
    }

    const layer = new PointCloudLayer<PointCloudPoint>({
      id: "plateau-point-cloud",
      data: data.points,
      coordinateSystem: COORDINATE_SYSTEM.LNGLAT,
      getPosition: (p) => p.position,
      getColor,
      pointSize: 2,
      pickable: true,
      onHover: ({ object, x, y }) => {
        onTooltip(object ? { x, y, point: object } : null);
      },
    });

    overlay.setProps({ layers: [layer] });
  }, [data, getColor, onTooltip]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
