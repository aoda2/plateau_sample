"use client";

import { TooltipInfo, PointClassification } from "@/types/pointCloud";

interface TooltipProps {
  info: TooltipInfo | null;
}

const CLASS_LABELS: Record<number, string> = {
  [PointClassification.UNCLASSIFIED]: "未分類",
  [PointClassification.GROUND]: "地面",
  [PointClassification.LOW_VEGETATION]: "低木",
  [PointClassification.MEDIUM_VEGETATION]: "中木",
  [PointClassification.HIGH_VEGETATION]: "高木",
  [PointClassification.BUILDING]: "建物",
  [PointClassification.WATER]: "水面",
};

export default function Tooltip({ info }: TooltipProps) {
  if (!info) return null;

  const { x, y, point } = info;
  const [lng, lat, alt] = point.position;

  // 画面端からはみ出さないよう調整
  const offsetX = x > window.innerWidth - 180 ? -170 : 12;
  const offsetY = y > window.innerHeight - 120 ? -110 : 12;

  return (
    <div
      style={{
        position: "fixed",
        left: x + offsetX,
        top: y + offsetY,
        background: "rgba(15, 20, 35, 0.95)",
        border: "1px solid rgba(126,184,247,0.3)",
        borderRadius: 8,
        padding: "10px 12px",
        pointerEvents: "none",
        zIndex: 100,
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
        fontSize: 11,
        color: "#c0ccdc",
        minWidth: 155,
        boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
      }}
    >
      <div
        style={{
          fontSize: 10,
          color: "#7eb8f7",
          fontWeight: 700,
          marginBottom: 6,
          letterSpacing: "0.06em",
        }}
      >
        点群情報
      </div>
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <tbody>
          <Row label="経度" value={lng.toFixed(6) + "°"} />
          <Row label="緯度" value={lat.toFixed(6) + "°"} />
          <Row label="標高" value={alt.toFixed(1) + " m"} highlight />
          <Row label="分類" value={CLASS_LABELS[point.classification] ?? String(point.classification)} />
          {point.intensity != null && (
            <Row label="輝度" value={point.intensity.toLocaleString()} />
          )}
        </tbody>
      </table>
    </div>
  );
}

function Row({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <tr>
      <td
        style={{
          color: "#6070888",
          paddingRight: 8,
          paddingBottom: 2,
          fontSize: 10,
          opacity: 0.7,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </td>
      <td
        style={{
          fontWeight: highlight ? 700 : 400,
          color: highlight ? "#7eb8f7" : "#c0ccdc",
          paddingBottom: 2,
        }}
      >
        {value}
      </td>
    </tr>
  );
}
