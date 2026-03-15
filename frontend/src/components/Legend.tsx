"use client";

import { ColorMode, PointCloudData } from "@/types/pointCloud";
import { buildLegendEntries, ColorRGB } from "@/lib/colorUtils";

interface LegendProps {
  colorMode: ColorMode;
  data?: PointCloudData;
}

function rgbToCss(color: ColorRGB): string {
  return `rgb(${color[0]},${color[1]},${color[2]})`;
}

const MODE_TITLES: Record<ColorMode, string> = {
  height: "標高",
  classification: "分類",
  intensity: "輝度",
};

export default function Legend({ colorMode, data }: LegendProps) {
  const entries = buildLegendEntries(colorMode, data);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 40,
        right: 16,
        background: "rgba(15, 20, 35, 0.88)",
        backdropFilter: "blur(8px)",
        borderRadius: 8,
        padding: "10px 12px",
        zIndex: 10,
        border: "1px solid rgba(255,255,255,0.08)",
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          color: "#7eb8f7",
          marginBottom: 6,
          letterSpacing: "0.08em",
        }}
      >
        {MODE_TITLES[colorMode]}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {entries.map((entry, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                background: rgbToCss(entry.color),
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 11, color: "#c0ccdc" }}>{entry.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
