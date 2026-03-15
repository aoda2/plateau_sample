"use client";

import { AreaTile, ColorMode } from "@/types/pointCloud";

export type ViewMode = "pointcloud" | "buildings";

interface ControlPanelProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  areas: AreaTile[];
  selectedAreaId: string;
  colorMode: ColorMode;
  loading: boolean;
  buildingCount?: number;
  buildingLoading?: boolean;
  showRoads: boolean;
  onShowRoadsChange: (v: boolean) => void;
  onAreaChange: (id: string) => void;
  onColorModeChange: (mode: ColorMode) => void;
}

const COLOR_MODES: { value: ColorMode; label: string; description: string }[] = [
  { value: "height", label: "標高別", description: "高さに応じて青→赤でカラーリング" },
  { value: "classification", label: "分類別", description: "建物・地面・植生・水などを色分け" },
  { value: "intensity", label: "輝度別", description: "レーザー反射強度でカラーリング" },
];

const TABS: { value: ViewMode; label: string }[] = [
  { value: "pointcloud", label: "点群" },
  { value: "buildings", label: "建物ポリゴン" },
];

export default function ControlPanel({
  viewMode,
  onViewModeChange,
  areas,
  selectedAreaId,
  colorMode,
  loading,
  buildingCount,
  buildingLoading,
  showRoads,
  onShowRoadsChange,
  onAreaChange,
  onColorModeChange,
}: ControlPanelProps) {
  return (
    <aside
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: 240,
        height: "100%",
        background: "rgba(15, 20, 35, 0.92)",
        backdropFilter: "blur(8px)",
        color: "#e8eaf0",
        padding: "20px 16px",
        boxSizing: "border-box",
        zIndex: 10,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 24,
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
      }}
    >
      {/* タイトル */}
      <div>
        <h1 style={{ fontSize: 14, fontWeight: 700, color: "#7eb8f7", margin: "0 0 4px" }}>
          PLATEAU ビューア
        </h1>
        <p style={{ fontSize: 11, color: "#8090a8", margin: 0, lineHeight: 1.5 }}>
          横浜市 3D 都市モデル
        </p>
      </div>

      {/* タブ切り替え */}
      <div style={{ display: "flex", gap: 4 }}>
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onViewModeChange(tab.value)}
            style={{
              flex: 1,
              padding: "7px 4px",
              borderRadius: 6,
              border: `1px solid ${viewMode === tab.value ? "#7eb8f7" : "#2a3550"}`,
              background: viewMode === tab.value ? "rgba(126,184,247,0.18)" : "rgba(255,255,255,0.03)",
              color: viewMode === tab.value ? "#7eb8f7" : "#7080a0",
              fontSize: 11,
              fontWeight: viewMode === tab.value ? 700 : 400,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 点群タブ */}
      {viewMode === "pointcloud" && (
        <>
          <section>
            <h2 style={{ fontSize: 11, fontWeight: 600, color: "#a0b0c8", margin: "0 0 8px", letterSpacing: "0.08em" }}>
              表示エリア
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {areas.map((area) => (
                <button
                  key={area.id}
                  onClick={() => onAreaChange(area.id)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: `1px solid ${selectedAreaId === area.id ? "#7eb8f7" : "#2a3550"}`,
                    background: selectedAreaId === area.id ? "rgba(126,184,247,0.15)" : "rgba(255,255,255,0.03)",
                    color: selectedAreaId === area.id ? "#7eb8f7" : "#c0ccdc",
                    fontSize: 12,
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.15s",
                  }}
                >
                  {area.label}
                  {loading && selectedAreaId === area.id && (
                    <span style={{ marginLeft: 8, fontSize: 10, color: "#7eb8f7", opacity: 0.7 }}>
                      読込中…
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: 11, fontWeight: 600, color: "#a0b0c8", margin: "0 0 8px", letterSpacing: "0.08em" }}>
              カラーリング
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {COLOR_MODES.map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => onColorModeChange(mode.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: `1px solid ${colorMode === mode.value ? "#7eb8f7" : "#2a3550"}`,
                    background: colorMode === mode.value ? "rgba(126,184,247,0.15)" : "rgba(255,255,255,0.03)",
                    color: colorMode === mode.value ? "#7eb8f7" : "#c0ccdc",
                    fontSize: 12,
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.15s",
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{mode.label}</div>
                  <div style={{ fontSize: 10, marginTop: 2, opacity: 0.7 }}>
                    {mode.description}
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* 建物ポリゴンタブ */}
      {viewMode === "buildings" && (
        <section>
          <h2 style={{ fontSize: 11, fontWeight: 600, color: "#a0b0c8", margin: "0 0 8px", letterSpacing: "0.08em" }}>
            データ情報
          </h2>
          <div style={{ fontSize: 12, color: "#c0ccdc", lineHeight: 1.8 }}>
            {buildingLoading ? (
              <span style={{ color: "#7eb8f7", opacity: 0.7 }}>読込中…</span>
            ) : (
              <>
                <div>建物数: {buildingCount?.toLocaleString() ?? "—"} 棟</div>
                <div style={{ marginTop: 4, fontSize: 11, color: "#6a7a90" }}>
                  PLATEAU 2023 CityGML
                  <br />
                  みなとみらい〜横浜駅周辺
                </div>
              </>
            )}
          </div>
          {/* 道路表示チェックボックス */}
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 14,
              cursor: "pointer",
              fontSize: 12,
              color: "#c0ccdc",
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={showRoads}
              onChange={(e) => onShowRoadsChange(e.target.checked)}
              style={{ width: 14, height: 14, accentColor: "#7eb8f7", cursor: "pointer" }}
            />
            道路も表示する
          </label>

          <div style={{ marginTop: 16, fontSize: 11, color: "#6a7a90", lineHeight: 1.7 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "rgb(30,140,210)" }} />
              低層 (〜10m)
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "rgb(200,140,60)" }} />
              中層 (10〜50m)
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "rgb(250,30,20)" }} />
              高層 (50m〜)
            </div>
          </div>
        </section>
      )}

      {/* データソース */}
      <section style={{ marginTop: "auto" }}>
        <p style={{ fontSize: 10, color: "#4a5870", lineHeight: 1.6, margin: 0 }}>
          データ:{" "}
          <a
            href="https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2023"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#5a8ab0" }}
          >
            PLATEAU 横浜市 2023
          </a>
        </p>
      </section>
    </aside>
  );
}
