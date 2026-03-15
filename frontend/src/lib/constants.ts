import { AreaTile, ViewPreset } from "@/types/pointCloud";

// 利用可能なエリアタイル
export const AREA_TILES: AreaTile[] = [
  {
    id: "yokohama-minato-mirai-plateau",
    label: "みなとみらい（PLATEAU 2023）",
    dataUrl: "/data/yokohama_plateau.json",
    center: [139.634, 35.458],
    zoom: 14.5,
  },
  {
    id: "yokohama-minato-mirai-01",
    label: "みなとみらい（合成データ）",
    dataUrl: "/data/sample_pointcloud.json",
    center: [139.634, 35.458],
    zoom: 14.5,
  },
];

// ビュープリセット
export const VIEW_PRESETS: ViewPreset[] = [
  {
    id: "daytime",
    label: "昼景",
    mapboxStyle: "mapbox://styles/mapbox/light-v11",
    colorMode: "height",
    pitch: 45,
  },
  {
    id: "nighttime",
    label: "夜景",
    mapboxStyle: "mapbox://styles/mapbox/dark-v11",
    colorMode: "classification",
    pitch: 50,
  },
  {
    id: "altitude",
    label: "高度強調",
    mapboxStyle: "mapbox://styles/mapbox/satellite-v9",
    colorMode: "height",
    pitch: 65,
  },
];

// 初期カメラ設定（横浜みなとみらい）
export const INITIAL_VIEW_STATE = {
  longitude: 139.634,
  latitude: 35.458,
  zoom: 14.5,
  pitch: 45,
  bearing: -15,
};
