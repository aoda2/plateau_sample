"""
citygml_to_geojson.py

PLATEAU CityGML の建物ポリゴンを deck.gl GeoJsonLayer 向け GeoJSON に変換します。
GroundSurface を建物フットプリントとして使用し、measuredHeight で押し出し高さを設定。

Usage:
    python citygml_to_geojson.py \
        --input /path/to/udx/bldg/ \
        --output ../frontend/public/data/yokohama_buildings.json
"""

import json
import argparse
import os
import sys
import glob as _glob

CITYGML_NS = {
    "bldg": "http://www.opengis.net/citygml/building/2.0",
    "gml":  "http://www.opengis.net/gml",
}


def parse_pos_list(text: str) -> list:
    """PLATEAU EPSG:6697 (lat, lng, height) → [(lng, lat, height)]"""
    vals = list(map(float, text.split()))
    return [(vals[i + 1], vals[i], vals[i + 2]) for i in range(0, len(vals) - 2, 3)]


def extract_building(bldg) -> dict | None:
    """1棟の bldg:Building 要素から GeoJSON Feature を生成する"""

    bid = bldg.get("{http://www.opengis.net/gml}id", "")

    # --- フットプリント取得 (GroundSurface 優先) ---
    footprint = None
    ground_pls = bldg.findall(".//bldg:GroundSurface//gml:posList", namespaces=CITYGML_NS)
    for pl in ground_pls:
        if not pl.text:
            continue
        verts = parse_pos_list(pl.text.strip())
        if len(verts) >= 3:
            footprint = [[v[0], v[1]] for v in verts]
            break

    # GroundSurface がない場合：最低 Z 平均のサーフェスを使用
    if footprint is None:
        best_poly = None
        best_avg_z = float("inf")
        for pl in bldg.findall(".//gml:posList", namespaces={"gml": CITYGML_NS["gml"]}):
            if not pl.text:
                continue
            verts = parse_pos_list(pl.text.strip())
            if len(verts) < 3:
                continue
            avg_z = sum(v[2] for v in verts) / len(verts)
            if avg_z < best_avg_z:
                best_avg_z = avg_z
                best_poly = [[v[0], v[1]] for v in verts]
        footprint = best_poly

    if not footprint:
        return None

    # --- 高さ取得 ---
    h_elem = bldg.find(".//bldg:measuredHeight", namespaces=CITYGML_NS)
    if h_elem is not None and h_elem.text:
        try:
            height = float(h_elem.text)
        except ValueError:
            height = None

    if h_elem is None or height is None:
        # Z 座標の最大–最小で推定
        all_z = []
        for pl in bldg.findall(".//gml:posList", namespaces={"gml": CITYGML_NS["gml"]}):
            if pl.text:
                vals = list(map(float, pl.text.split()))
                all_z.extend(vals[2::3])
        height = (max(all_z) - min(all_z)) if all_z else 3.0

    height = max(1.0, round(height, 2))

    # --- 建物用途 ---
    u_elem = bldg.find(".//bldg:usage", namespaces=CITYGML_NS)
    usage = u_elem.text.strip() if u_elem is not None and u_elem.text else ""

    return {
        "type": "Feature",
        "id": bid,
        "geometry": {
            "type": "Polygon",
            "coordinates": [footprint],
        },
        "properties": {
            "height": height,
            "usage": usage,
        },
    }


def convert_file(gml_path: str) -> list:
    try:
        from lxml import etree
        tree = etree.parse(gml_path)
    except Exception as e:
        print(f"  [skip] {os.path.basename(gml_path)}: {e}")
        return []

    root = tree.getroot()
    buildings = root.findall(".//bldg:Building", namespaces=CITYGML_NS)

    features = []
    for bldg in buildings:
        feat = extract_building(bldg)
        if feat:
            features.append(feat)
    return features


def main():
    parser = argparse.ArgumentParser(description="PLATEAU CityGML → GeoJSON converter")
    parser.add_argument("--input", required=True, help="GML ファイルまたはディレクトリ")
    parser.add_argument(
        "--output",
        default=os.path.join(os.path.dirname(__file__), "../frontend/public/data/yokohama_buildings.json"),
        help="出力 JSON ファイルパス",
    )
    args = parser.parse_args()

    try:
        from lxml import etree  # noqa: F401
    except ImportError:
        sys.exit("lxml が必要です: pip3 install lxml")

    if os.path.isdir(args.input):
        paths = sorted(_glob.glob(os.path.join(args.input, "**", "*_bldg_*.gml"), recursive=True))
    elif "*" in args.input or "?" in args.input:
        paths = sorted(_glob.glob(args.input, recursive=True))
    else:
        paths = [args.input]

    if not paths:
        sys.exit(f"GML ファイルが見つかりません: {args.input}")

    print(f"Processing {len(paths)} GML file(s) ...")
    all_features = []
    for p in paths:
        feats = convert_file(p)
        all_features.extend(feats)
        print(f"  {os.path.basename(p)} → {len(feats)} buildings  (total {len(all_features)})")

    if not all_features:
        sys.exit("建物データが生成できませんでした")

    # bounds 計算
    all_lngs = [c[0] for f in all_features for c in f["geometry"]["coordinates"][0]]
    all_lats = [c[1] for f in all_features for c in f["geometry"]["coordinates"][0]]
    heights  = [f["properties"]["height"] for f in all_features]

    geojson = {
        "type": "FeatureCollection",
        "metadata": {
            "name": "横浜市 建物ポリゴン (PLATEAU 2023)",
            "count": len(all_features),
            "bounds": {
                "minLng": min(all_lngs), "maxLng": max(all_lngs),
                "minLat": min(all_lats), "maxLat": max(all_lats),
                "minHeight": min(heights), "maxHeight": max(heights),
            },
        },
        "features": all_features,
    }

    out_path = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(geojson, f, ensure_ascii=False, separators=(",", ":"))

    size_mb = os.path.getsize(out_path) / 1024 / 1024
    print(f"\nDone! {len(all_features)} buildings → {out_path} ({size_mb:.1f} MB)")
    print(f"Bounds: {geojson['metadata']['bounds']}")


if __name__ == "__main__":
    main()
