import { ColorMode, ColorRGB, PointCloudPoint, PointCloudData } from "@/types/pointCloud";
export type { ColorRGB };

// 線形補間ヘルパー
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

// 標高→色（青→緑→黄→赤）
function altitudeToColor(alt: number, minAlt: number, maxAlt: number): ColorRGB {
  const t = maxAlt > minAlt ? (alt - minAlt) / (maxAlt - minAlt) : 0;
  if (t < 0.25) {
    const u = t / 0.25;
    return [0, Math.round(lerp(100, 200, u)), Math.round(lerp(200, 100, u))];
  } else if (t < 0.5) {
    const u = (t - 0.25) / 0.25;
    return [Math.round(lerp(0, 255, u)), Math.round(lerp(200, 255, u)), 0];
  } else if (t < 0.75) {
    const u = (t - 0.5) / 0.25;
    return [255, Math.round(lerp(255, 150, u)), 0];
  } else {
    const u = (t - 0.75) / 0.25;
    return [255, Math.round(lerp(150, 50, u)), Math.round(lerp(0, 50, u))];
  }
}

// 分類コード→色
const CLASSIFICATION_COLORS: Record<number, ColorRGB> = {
  0: [180, 180, 180],  // 未分類: グレー
  2: [139, 115, 85],   // 地面: 茶色
  3: [100, 180, 80],   // 低木: 薄緑
  4: [60, 150, 60],    // 中木: 緑
  5: [20, 120, 40],    // 高木: 濃緑
  6: [220, 140, 80],   // 建物: オレンジ
  9: [60, 120, 200],   // 水: 青
};

function classificationToColor(cls: number): ColorRGB {
  return CLASSIFICATION_COLORS[cls] ?? [200, 200, 200];
}

// 輝度→色（白→黄→オレンジ→赤）
function intensityToColor(intensity: number): ColorRGB {
  const t = Math.max(0, Math.min(1, intensity / 65535));
  if (t < 0.5) {
    const u = t / 0.5;
    return [255, Math.round(lerp(255, 200, u)), Math.round(lerp(255, 0, u))];
  } else {
    const u = (t - 0.5) / 0.5;
    return [255, Math.round(lerp(200, 50, u)), 0];
  }
}

/**
 * カラーモードと点群データからgetColor関数を返す
 * deck.gl PointCloudLayer の getColor プロパティに渡す
 */
export function buildGetColor(
  colorMode: ColorMode,
  data: PointCloudData
): (point: PointCloudPoint) => ColorRGB {
  const { minAlt, maxAlt } = data.bounds;
  switch (colorMode) {
    case "height":
      return (p) => altitudeToColor(p.position[2], minAlt, maxAlt);
    case "classification":
      return (p) => classificationToColor(p.classification);
    case "intensity":
      return (p) => intensityToColor(p.intensity ?? 32767);
  }
}

// 凡例データ
export interface LegendEntry {
  color: ColorRGB;
  label: string;
}

export function buildLegendEntries(colorMode: ColorMode, data?: PointCloudData): LegendEntry[] {
  if (colorMode === "classification") {
    return [
      { color: CLASSIFICATION_COLORS[6], label: "建物" },
      { color: CLASSIFICATION_COLORS[2], label: "地面" },
      { color: CLASSIFICATION_COLORS[5], label: "高木" },
      { color: CLASSIFICATION_COLORS[3], label: "低木" },
      { color: CLASSIFICATION_COLORS[9], label: "水" },
      { color: CLASSIFICATION_COLORS[0], label: "その他" },
    ];
  }

  if (colorMode === "height") {
    const maxAlt = data?.bounds.maxAlt ?? 300;
    return [
      { color: [255, 50, 50], label: `${Math.round(maxAlt)}m以上` },
      { color: [255, 200, 0], label: `${Math.round(maxAlt * 0.5)}m` },
      { color: [0, 200, 100], label: `${Math.round(maxAlt * 0.25)}m` },
      { color: [0, 100, 200], label: "0m（地面）" },
    ];
  }

  return [
    { color: [255, 50, 0], label: "高輝度" },
    { color: [255, 200, 0], label: "中輝度" },
    { color: [255, 255, 255], label: "低輝度" },
  ];
}
