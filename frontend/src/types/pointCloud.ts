// WGS84 座標 [経度, 緯度, 標高(m)]
export type Position3D = [number, number, number];

// RGB 色値 (0–255)
export type ColorRGB = [number, number, number];

// LAS 1.4 / PLATEAU 分類コード
export const PointClassification = {
  UNCLASSIFIED: 0,
  GROUND: 2,
  LOW_VEGETATION: 3,
  MEDIUM_VEGETATION: 4,
  HIGH_VEGETATION: 5,
  BUILDING: 6,
  WATER: 9,
} as const;
export type PointClassification =
  (typeof PointClassification)[keyof typeof PointClassification];

// 点群の1点
export interface PointCloudPoint {
  position: Position3D;
  classification: PointClassification;
  intensity?: number; // 0–65535
  color?: ColorRGB;
}

// 点群データファイルのルート構造
export interface PointCloudData {
  id: string;
  name: string;
  bounds: {
    minLng: number;
    maxLng: number;
    minLat: number;
    maxLat: number;
    minAlt: number;
    maxAlt: number;
  };
  source?: string;
  points: PointCloudPoint[];
}

// 左パネルで選択できるメッシュタイル
export interface AreaTile {
  id: string;
  label: string;
  dataUrl: string;
  center: [number, number]; // [lng, lat]
  zoom: number;
}

// カラーリングモード
export type ColorMode = "height" | "classification" | "intensity";

// ビュープリセット
export interface ViewPreset {
  id: string;
  label: string;
  mapboxStyle: string;
  colorMode: ColorMode;
  pitch?: number;
}

// ツールチップ表示データ
export interface TooltipInfo {
  x: number;
  y: number;
  point: PointCloudPoint;
}
