"use client";

import { BuildingTooltipInfo, USAGE_LABELS } from "@/types/building";

interface Props {
  info: BuildingTooltipInfo | null;
}

export default function BuildingTooltip({ info }: Props) {
  if (!info) return null;

  const usageLabel = USAGE_LABELS[info.usage] ?? (info.usage || "不明");

  return (
    <div
      style={{
        position: "fixed",
        left: info.x + 14,
        top: info.y - 10,
        pointerEvents: "none",
        background: "rgba(15,20,35,0.93)",
        backdropFilter: "blur(6px)",
        border: "1px solid rgba(126,184,247,0.25)",
        borderRadius: 8,
        padding: "10px 14px",
        color: "#e8eaf0",
        fontSize: 12,
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
        zIndex: 100,
        lineHeight: 1.8,
        minWidth: 160,
      }}
    >
      <div style={{ fontWeight: 700, color: "#7eb8f7", marginBottom: 4 }}>
        建物情報
      </div>
      <div>
        <span style={{ color: "#8090a8" }}>高さ: </span>
        {info.height.toFixed(1)} m
      </div>
      <div>
        <span style={{ color: "#8090a8" }}>用途: </span>
        {usageLabel}
      </div>
    </div>
  );
}
