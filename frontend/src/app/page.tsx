"use client";

import dynamic from "next/dynamic";
import { useState, useCallback, useMemo } from "react";
import { ColorMode, TooltipInfo, ViewPreset } from "@/types/pointCloud";
import { BuildingTooltipInfo } from "@/types/building";
import { AREA_TILES, VIEW_PRESETS } from "@/lib/constants";
import { usePointCloud } from "@/hooks/usePointCloud";
import { useBuildings } from "@/hooks/useBuildings";
import ControlPanel, { ViewMode } from "@/components/ControlPanel";
import PresetToolbar from "@/components/PresetToolbar";
import Legend from "@/components/Legend";
import Tooltip from "@/components/Tooltip";
import BuildingTooltip from "@/components/BuildingTooltip";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });
const BuildingView = dynamic(() => import("@/components/BuildingView"), { ssr: false });

const BUILDING_DATA_URL = "/data/yokohama_buildings.json";
const ROAD_DATA_URL = "/data/yokohama_roads.json";

export default function ViewerPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("pointcloud");
  const [selectedAreaId, setSelectedAreaId] = useState(AREA_TILES[0].id);
  const [activePresetId, setActivePresetId] = useState<string>("daytime");
  const [colorMode, setColorMode] = useState<ColorMode>("height");
  const [tooltipInfo, setTooltipInfo] = useState<TooltipInfo | null>(null);
  const [buildingTooltip, setBuildingTooltip] = useState<BuildingTooltipInfo | null>(null);
  const [showRoads, setShowRoads] = useState(false);

  const selectedArea = useMemo(
    () => AREA_TILES.find((a) => a.id === selectedAreaId) ?? AREA_TILES[0],
    [selectedAreaId]
  );

  const activePreset: ViewPreset = useMemo(
    () => VIEW_PRESETS.find((p) => p.id === activePresetId) ?? VIEW_PRESETS[0],
    [activePresetId]
  );

  const { data, loading, error } = usePointCloud(selectedArea.dataUrl);
  const { data: buildingData, loading: buildingLoading } = useBuildings(BUILDING_DATA_URL);
  const { data: roadData } = useBuildings(ROAD_DATA_URL);

  const handlePresetChange = useCallback((id: string) => {
    const preset = VIEW_PRESETS.find((p) => p.id === id);
    if (preset) {
      setActivePresetId(id);
      setColorMode(preset.colorMode);
    }
  }, []);

  const handleTooltip = useCallback((info: TooltipInfo | null) => {
    setTooltipInfo(info);
  }, []);

  const handleBuildingTooltip = useCallback((info: BuildingTooltipInfo | null) => {
    setBuildingTooltip(info);
  }, []);

  const isLoading = viewMode === "pointcloud" ? loading : false;
  const currentError = viewMode === "pointcloud" ? error : null;

  return (
    <main style={{ position: "relative", width: "100vw", height: "100vh", overflow: "hidden" }}>
      {/* 点群ビュー */}
      <div style={{ display: viewMode === "pointcloud" ? "block" : "none", width: "100%", height: "100%" }}>
        <MapView
          data={data}
          colorMode={colorMode}
          mapboxStyle={activePreset.mapboxStyle}
          pitch={activePreset.pitch}
          isActive={viewMode === "pointcloud"}
          onTooltip={handleTooltip}
        />
      </div>

      {/* 建物ポリゴンビュー */}
      <div style={{ display: viewMode === "buildings" ? "block" : "none", width: "100%", height: "100%" }}>
        <BuildingView
          data={buildingData}
          roadData={roadData}
          showRoads={showRoads}
          mapboxStyle={activePreset.mapboxStyle}
          pitch={activePreset.pitch}
          isActive={viewMode === "buildings"}
          onTooltip={handleBuildingTooltip}
        />
      </div>

      {/* 左パネル */}
      <ControlPanel
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        areas={AREA_TILES}
        selectedAreaId={selectedAreaId}
        colorMode={colorMode}
        loading={loading}
        buildingCount={buildingData?.metadata.count}
        buildingLoading={buildingLoading}
        showRoads={showRoads}
        onShowRoadsChange={setShowRoads}
        onAreaChange={setSelectedAreaId}
        onColorModeChange={setColorMode}
      />

      {/* プリセットツールバー */}
      <PresetToolbar
        presets={VIEW_PRESETS}
        activePresetId={activePresetId}
        onPresetChange={handlePresetChange}
      />

      {/* 凡例（点群タブのみ） */}
      {viewMode === "pointcloud" && (
        <Legend colorMode={colorMode} data={data ?? undefined} />
      )}

      {/* ツールチップ */}
      {viewMode === "pointcloud" && <Tooltip info={tooltipInfo} />}
      {viewMode === "buildings" && <BuildingTooltip info={buildingTooltip} />}

      {/* ローディング */}
      {isLoading && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "rgba(15,20,35,0.9)",
            borderRadius: 10,
            padding: "16px 24px",
            color: "#7eb8f7",
            fontSize: 13,
            zIndex: 20,
            fontFamily: "'Noto Sans JP', system-ui, sans-serif",
            border: "1px solid rgba(126,184,247,0.2)",
          }}
        >
          {viewMode === "pointcloud" ? "点群データを読み込み中…" : "建物データを読み込み中…"}
        </div>
      )}

      {/* エラー */}
      {currentError && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "rgba(35,15,15,0.95)",
            borderRadius: 10,
            padding: "16px 24px",
            color: "#f08080",
            fontSize: 13,
            zIndex: 20,
            fontFamily: "'Noto Sans JP', system-ui, sans-serif",
            border: "1px solid rgba(240,128,128,0.3)",
            maxWidth: 300,
            textAlign: "center",
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 6 }}>データ読み込みエラー</div>
          <div style={{ fontSize: 11, opacity: 0.8 }}>{currentError}</div>
        </div>
      )}
    </main>
  );
}
