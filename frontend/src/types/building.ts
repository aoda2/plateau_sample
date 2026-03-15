export interface BuildingFeature {
  type: "Feature";
  id: string;
  geometry: {
    type: "Polygon";
    coordinates: [number, number][][];
  };
  properties: {
    height: number;
    usage: string;
  };
}

export interface BuildingData {
  type: "FeatureCollection";
  metadata: {
    name: string;
    count: number;
    bounds: {
      minLng: number;
      maxLng: number;
      minLat: number;
      maxLat: number;
      minHeight: number;
      maxHeight: number;
    };
  };
  features: BuildingFeature[];
}

export interface BuildingTooltipInfo {
  x: number;
  y: number;
  buildingId: string;
  height: number;
  usage: string;
}

// PLATEAU 建物用途コード
export const USAGE_LABELS: Record<string, string> = {
  "401": "住宅",
  "411": "集合住宅",
  "421": "業務用建物",
  "431": "商業用建物",
  "441": "公益施設",
  "451": "文化施設",
  "461": "医療施設",
  "471": "教育施設",
  "481": "工場",
  "491": "倉庫",
  "501": "農業施設",
  "511": "運輸施設",
  "521": "公共施設",
};
