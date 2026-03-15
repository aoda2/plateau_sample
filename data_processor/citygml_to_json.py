"""
citygml_to_json.py

PLATEAU の CityGML (.gml) または LAS/LAZ (.las/.laz) ファイルを
フロントエンドが読み込む JSON 形式に変換します。

Usage:
    # CityGML から変換
    python citygml_to_json.py --input /path/to/53393546_bldg_6697_op.gml --output ../frontend/public/data/yokohama.json

    # LAS/LAZ から変換
    python citygml_to_json.py --input /path/to/points.las --output ../frontend/public/data/yokohama.json

    # 点数を制限（デフォルト: 500000）
    python citygml_to_json.py --input ... --output ... --max-points 200000
"""

import json
import argparse
import os
import sys
import math


# ------------------------------------------------------------------ #
# LAS 変換
# ------------------------------------------------------------------ #

def convert_las(input_path: str, max_points: int) -> dict:
    try:
        import laspy
        import numpy as np
    except ImportError:
        sys.exit("laspy と numpy が必要です: pip install laspy[lazrs] numpy")

    print(f"Reading LAS/LAZ: {input_path}")
    las = laspy.read(input_path)

    # 座標を WGS84 (度) に変換
    # PLATEAU LAS は日本平面直角座標系 第9系 (EPSG:6677) で格納
    # las.x = Easting (Y軸), las.y = Northing (X軸)
    try:
        from pyproj import Transformer
        transformer = Transformer.from_crs("EPSG:6677", "EPSG:4326", always_xy=True)
        lngs, lats = transformer.transform(np.array(las.x), np.array(las.y))
    except ImportError:
        print("pyproj not found. Assuming coordinates are already WGS84 (lon/lat).")
        lngs = np.array(las.x)
        lats = np.array(las.y)

    alts = np.array(las.z)
    n_total = len(lngs)

    # サブサンプリング
    if n_total > max_points:
        idx = np.random.choice(n_total, max_points, replace=False)
        lngs, lats, alts = lngs[idx], lats[idx], alts[idx]

    # 分類コード
    try:
        classifications = np.array(las.classification, dtype=int)
        if n_total > max_points:
            classifications = classifications[idx]
    except Exception:
        classifications = np.zeros(len(lngs), dtype=int)

    # 輝度
    try:
        intensities = np.array(las.intensity, dtype=int)
        if n_total > max_points:
            intensities = intensities[idx]
    except Exception:
        intensities = np.zeros(len(lngs), dtype=int)

    points = [
        {
            "position": [round(float(lngs[i]), 6), round(float(lats[i]), 6), round(float(alts[i]), 2)],
            "classification": int(classifications[i]),
            "intensity": int(intensities[i]),
        }
        for i in range(len(lngs))
    ]

    bounds = {
        "minLng": float(lngs.min()), "maxLng": float(lngs.max()),
        "minLat": float(lats.min()), "maxLat": float(lats.max()),
        "minAlt": float(alts.min()), "maxAlt": float(alts.max()),
    }

    return {
        "id": os.path.splitext(os.path.basename(input_path))[0],
        "name": os.path.basename(input_path),
        "bounds": bounds,
        "source": "PLATEAU LAS/LAZ",
        "points": points,
    }


# ------------------------------------------------------------------ #
# CityGML 変換
# ------------------------------------------------------------------ #

CITYGML_NS = {
    "core": "http://www.opengis.net/citygml/2.0",
    "bldg": "http://www.opengis.net/citygml/building/2.0",
    "gml": "http://www.opengis.net/gml",
}


def parse_pos_list(text: str) -> list:
    """GML posList テキストを (lng, lat, z) タプルのリストに変換
    PLATEAU EPSG:6697 は (lat, lng, height) 順なので swap する"""
    vals = list(map(float, text.split()))
    # vals[i]=lat, vals[i+1]=lng, vals[i+2]=height → (lng, lat, height)
    return [(vals[i + 1], vals[i], vals[i + 2]) for i in range(0, len(vals) - 2, 3)]


def sample_polygon(vertices: list, density: float = 0.03) -> list:
    """
    ポリゴン面（屋根・壁面どちらも可）上に一定密度でランダム点をサンプリングします。
    density: 1m² あたりの点数
    vertices: (lng, lat, height_m) のリスト
    """
    import math, random
    if len(vertices) < 3:
        return []

    # (lng, lat, h) → メートル座標に変換（横浜付近）
    LNG_TO_M = 91000.0   # 1度 ≈ 91km
    LAT_TO_M = 111000.0  # 1度 ≈ 111km

    def to_m(v):
        return (v[0] * LNG_TO_M, v[1] * LAT_TO_M, v[2])

    def cross3(a, b):
        return (
            a[1]*b[2] - a[2]*b[1],
            a[2]*b[0] - a[0]*b[2],
            a[0]*b[1] - a[1]*b[0],
        )

    def sub3(a, b):
        return (a[0]-b[0], a[1]-b[1], a[2]-b[2])

    def norm3(v):
        return math.sqrt(v[0]**2 + v[1]**2 + v[2]**2)

    verts_m = [to_m(v) for v in vertices]
    p0 = verts_m[0]

    # 三角分割して合計面積を計算（3D クロス積）
    triangles = []
    for i in range(1, len(verts_m) - 1):
        v1 = sub3(verts_m[i],     p0)
        v2 = sub3(verts_m[i + 1], p0)
        area = norm3(cross3(v1, v2)) / 2.0
        triangles.append((area, i))

    total_area = sum(t[0] for t in triangles)
    if total_area < 1e-6:
        return []

    n_points = max(1, int(total_area * density))
    n_points = min(n_points, 3000)

    rng = random.Random()
    points = []
    for _ in range(n_points):
        # 面積加重でランダムに三角形を選択
        r = rng.random() * total_area
        cumsum = 0.0
        tri_i = triangles[-1][1]
        for area, idx in triangles:
            cumsum += area
            if cumsum >= r:
                tri_i = idx
                break
        # 三角形内のランダム点（lng/lat/h 空間）
        r1, r2 = rng.random(), rng.random()
        if r1 + r2 > 1:
            r1, r2 = 1 - r1, 1 - r2
        p = (
            vertices[0][0] + r1 * (vertices[tri_i][0] - vertices[0][0]) + r2 * (vertices[tri_i + 1][0] - vertices[0][0]),
            vertices[0][1] + r1 * (vertices[tri_i][1] - vertices[0][1]) + r2 * (vertices[tri_i + 1][1] - vertices[0][1]),
            vertices[0][2] + r1 * (vertices[tri_i][2] - vertices[0][2]) + r2 * (vertices[tri_i + 1][2] - vertices[0][2]),
        )
        points.append(p)
    return points


def _parse_single_citygml(input_path: str, all_points: list, max_points: int) -> None:
    """1つの GML ファイルを読み込んで all_points に追記する"""
    from lxml import etree

    # EPSG:6697 (JGD2011 3D geographic) ≈ WGS84: 差は最大 1m 以下なので変換不要
    # parse_pos_list で既に (lng, lat, height) に swap 済み

    try:
        tree = etree.parse(input_path)
    except Exception as e:
        print(f"  [skip] {os.path.basename(input_path)}: {e}")
        return

    root = tree.getroot()
    buildings = root.findall(
        ".//bldg:Building", namespaces={"bldg": CITYGML_NS["bldg"]}
    )

    for bldg in buildings:
        pos_lists = bldg.findall(
            ".//gml:posList", namespaces={"gml": CITYGML_NS["gml"]}
        )
        for pl in pos_lists:
            if pl.text is None:
                continue
            try:
                verts = parse_pos_list(pl.text.strip())
            except Exception:
                continue
            for p in sample_polygon(verts):
                all_points.append({
                    "position": [round(p[0], 6), round(p[1], 6), round(p[2], 2)],
                    "classification": 6,  # BUILDING
                    "intensity": 50000,
                })
        if len(all_points) >= max_points:
            return


def convert_citygml(input_path: str, max_points: int) -> dict:
    try:
        from lxml import etree  # noqa: F401
    except ImportError:
        sys.exit("lxml が必要です: pip install lxml")

    # 単一ファイルまたはディレクトリ（glob）のどちらでも受け付ける
    import glob as _glob
    if os.path.isdir(input_path):
        paths = sorted(_glob.glob(os.path.join(input_path, "**", "*_bldg_*.gml"), recursive=True))
    elif "*" in input_path or "?" in input_path:
        paths = sorted(_glob.glob(input_path, recursive=True))
    else:
        paths = [input_path]

    if not paths:
        sys.exit(f"GML ファイルが見つかりません: {input_path}")

    print(f"Processing {len(paths)} GML file(s) ...")
    all_points: list = []
    for p in paths:
        if len(all_points) >= max_points:
            break
        print(f"  Reading {os.path.basename(p)} ...")
        _parse_single_citygml(p, all_points, max_points)
        print(f"    → {len(all_points):,} points so far")

    all_points = all_points[:max_points]

    if not all_points:
        sys.exit("点群が生成できませんでした。CityGML のスキーマを確認してください。")

    lngs = [p["position"][0] for p in all_points]
    lats = [p["position"][1] for p in all_points]
    alts = [p["position"][2] for p in all_points]

    bounds = {
        "minLng": min(lngs), "maxLng": max(lngs),
        "minLat": min(lats), "maxLat": max(lats),
        "minAlt": min(alts), "maxAlt": max(alts),
    }

    name = os.path.basename(input_path.rstrip("/\\"))
    return {
        "id": os.path.splitext(name)[0],
        "name": name,
        "bounds": bounds,
        "source": "PLATEAU CityGML",
        "points": all_points,
    }


# ------------------------------------------------------------------ #
# エントリーポイント
# ------------------------------------------------------------------ #

def main():
    parser = argparse.ArgumentParser(description="PLATEAU CityGML/LAS → JSON converter")
    parser.add_argument("--input", required=True, help="Input .gml / .las / .laz file path")
    parser.add_argument(
        "--output",
        default=os.path.join(os.path.dirname(__file__), "../frontend/public/data/yokohama.json"),
        help="Output JSON file path",
    )
    parser.add_argument("--max-points", type=int, default=500000, help="Maximum number of points")
    args = parser.parse_args()

    ext = os.path.splitext(args.input)[1].lower()
    if ext in (".las", ".laz"):
        data = convert_las(args.input, args.max_points)
    elif ext in (".gml", ".xml") or os.path.isdir(args.input) or "*" in args.input:
        data = convert_citygml(args.input, args.max_points)
    else:
        sys.exit(f"Unsupported file type: {ext}")

    out_path = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    print(f"Writing {len(data['points']):,} points to {out_path} ...")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

    size_mb = os.path.getsize(out_path) / 1024 / 1024
    print(f"Done! File size: {size_mb:.1f} MB")
    print(f"Bounds: {data['bounds']}")


if __name__ == "__main__":
    main()
