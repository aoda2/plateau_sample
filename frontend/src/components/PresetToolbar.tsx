"use client";

import { ViewPreset } from "@/types/pointCloud";

interface PresetToolbarProps {
  presets: ViewPreset[];
  activePresetId: string;
  onPresetChange: (id: string) => void;
}

export default function PresetToolbar({
  presets,
  activePresetId,
  onPresetChange,
}: PresetToolbarProps) {
  const icons: Record<string, string> = {
    daytime: "☀️",
    nighttime: "🌃",
    altitude: "🏔️",
  };

  return (
    <div
      style={{
        position: "absolute",
        top: 16,
        left: "50%",
        transform: "translateX(-50%) translateX(120px)", // コントロールパネル分オフセット
        display: "flex",
        gap: 8,
        zIndex: 10,
        background: "rgba(15, 20, 35, 0.85)",
        backdropFilter: "blur(8px)",
        borderRadius: 10,
        padding: "6px 8px",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {presets.map((preset) => (
        <button
          key={preset.id}
          onClick={() => onPresetChange(preset.id)}
          title={preset.label}
          style={{
            padding: "6px 14px",
            borderRadius: 7,
            border: `1px solid ${activePresetId === preset.id ? "#7eb8f7" : "transparent"}`,
            background:
              activePresetId === preset.id
                ? "rgba(126,184,247,0.2)"
                : "transparent",
            color: activePresetId === preset.id ? "#7eb8f7" : "#8090a8",
            fontSize: 12,
            fontWeight: activePresetId === preset.id ? 700 : 400,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 5,
            transition: "all 0.15s",
            fontFamily: "'Noto Sans JP', system-ui, sans-serif",
          }}
        >
          <span>{icons[preset.id] ?? "◎"}</span>
          <span>{preset.label}</span>
        </button>
      ))}
    </div>
  );
}
