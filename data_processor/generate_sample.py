"""
generate_sample.py

横浜市みなとみらい周辺の合成点群データを生成します。
実際の PLATEAU データがなくても、デモ用の JSON ファイルを作成できます。

Usage:
    python generate_sample.py [--points 100000] [--output ../frontend/public/data/sample_pointcloud.json]
"""

import json
import math
import random
import argparse
import os

try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False
    print("numpy not found. Using pure Python (slower).")


# みなとみらい周辺のバウンディングボックス
BOUNDS = {
    "minLng": 139.626,
    "maxLng": 139.642,
    "minLat": 35.452,
    "maxLat": 35.464,
    "minAlt": 0.0,
    "maxAlt": 300.0,
}

# LAS 1.4 / PLATEAU 分類コード
CLASSIFICATION = {
    "UNCLASSIFIED": 0,
    "GROUND": 2,
    "LOW_VEGETATION": 3,
    "MEDIUM_VEGETATION": 4,
    "HIGH_VEGETATION": 5,
    "BUILDING": 6,
    "WATER": 9,
}

# みなとみらいのランドマーク建物（簡易モデル）
BUILDINGS = [
    # [center_lng, center_lat, width_deg, depth_deg, height_m, name]
    [139.6325, 35.4585, 0.0008, 0.0006, 296.0, "横浜ランドマークタワー"],
    [139.6340, 35.4580, 0.0005, 0.0005, 180.0, "クイーンズスクエア"],
    [139.6315, 35.4560, 0.0006, 0.0006, 150.0, "ワールドポーターズ周辺"],
    [139.6280, 35.4570, 0.0010, 0.0008, 120.0, "横浜美術館周辺"],
    [139.6360, 35.4565, 0.0007, 0.0005, 200.0, "コスモワールド周辺"],
    [139.6350, 35.4620, 0.0008, 0.0006, 90.0, "日産本社ビル"],
    [139.6290, 35.4620, 0.0012, 0.0010, 70.0, "パシフィコ横浜"],
    [139.6400, 35.4600, 0.0006, 0.0006, 110.0, "横浜ベイホテル東急"],
]

# 海・港湾エリア（水域）
WATER_AREAS = [
    # [min_lng, max_lng, min_lat, max_lat]
    [139.637, 139.642, 35.452, 35.462],  # 横浜港
    [139.626, 139.632, 35.452, 35.455],  # みなとみらい運河
]

# 公園・緑地エリア
PARK_AREAS = [
    [139.627, 139.632, 35.458, 35.463],  # みなとみらい中央公園
    [139.634, 139.638, 35.455, 35.458],  # 臨港パーク
]


def is_in_water(lng: float, lat: float) -> bool:
    for area in WATER_AREAS:
        if area[0] <= lng <= area[1] and area[2] <= lat <= area[3]:
            return True
    return False


def is_in_park(lng: float, lat: float) -> bool:
    for area in PARK_AREAS:
        if area[0] <= lng <= area[1] and area[2] <= lat <= area[3]:
            return True
    return False


def get_building_height(lng: float, lat: float) -> float:
    """指定した座標がビルの内部にある場合、そのビルの高さを返す。なければ0。"""
    for b in BUILDINGS:
        clng, clat, w, d, h, _ = b
        if abs(lng - clng) <= w / 2 and abs(lat - clat) <= d / 2:
            return h
    return 0.0


def generate_points_numpy(n_points: int) -> list:
    """numpy を使った高速点群生成"""
    points = []
    rng = np.random.default_rng(42)

    # 地面点（約 30%）
    n_ground = int(n_points * 0.30)
    lngs = rng.uniform(BOUNDS["minLng"], BOUNDS["maxLng"], n_ground)
    lats = rng.uniform(BOUNDS["minLat"], BOUNDS["maxLat"], n_ground)
    for i in range(n_ground):
        if not is_in_water(lngs[i], lats[i]):
            points.append({
                "position": [round(float(lngs[i]), 6), round(float(lats[i]), 6), round(float(rng.uniform(0, 1)), 2)],
                "classification": CLASSIFICATION["GROUND"],
                "intensity": int(rng.integers(30000, 50000)),
            })

    # 建物点（約 40%）
    n_building = int(n_points * 0.40)
    for _ in range(n_building):
        b = BUILDINGS[rng.integers(0, len(BUILDINGS))]
        clng, clat, w, d, h, _ = b
        lng = float(rng.uniform(clng - w / 2, clng + w / 2))
        lat = float(rng.uniform(clat - d / 2, clat + d / 2))
        # 外壁・屋上に点を配置
        mode = rng.integers(0, 3)
        if mode == 0:  # 屋上
            z = h + float(rng.uniform(-2, 2))
        elif mode == 1:  # 南北壁
            z = float(rng.uniform(0, h))
            lat = clat + (d / 2) * (1 if rng.random() > 0.5 else -1)
        else:  # 東西壁
            z = float(rng.uniform(0, h))
            lng = clng + (w / 2) * (1 if rng.random() > 0.5 else -1)
        points.append({
            "position": [round(lng, 6), round(lat, 6), round(z, 2)],
            "classification": CLASSIFICATION["BUILDING"],
            "intensity": int(rng.integers(40000, 60000)),
        })

    # 植生点（約 15%）
    n_veg = int(n_points * 0.15)
    lngs = rng.uniform(BOUNDS["minLng"], BOUNDS["maxLng"], n_veg)
    lats = rng.uniform(BOUNDS["minLat"], BOUNDS["maxLat"], n_veg)
    for i in range(n_veg):
        if is_in_park(lngs[i], lats[i]):
            h = float(rng.uniform(3, 20))
            cls = CLASSIFICATION["LOW_VEGETATION"] if h < 8 else CLASSIFICATION["HIGH_VEGETATION"]
            points.append({
                "position": [round(float(lngs[i]), 6), round(float(lats[i]), 6), round(h, 2)],
                "classification": cls,
                "intensity": int(rng.integers(10000, 30000)),
            })

    # 水面点（約 15%）
    n_water = int(n_points * 0.15)
    lngs = rng.uniform(BOUNDS["minLng"], BOUNDS["maxLng"], n_water)
    lats = rng.uniform(BOUNDS["minLat"], BOUNDS["maxLat"], n_water)
    for i in range(n_water):
        if is_in_water(lngs[i], lats[i]):
            points.append({
                "position": [round(float(lngs[i]), 6), round(float(lats[i]), 6), round(float(rng.uniform(-0.5, 0.5)), 2)],
                "classification": CLASSIFICATION["WATER"],
                "intensity": int(rng.integers(5000, 15000)),
            })

    return points


def generate_points_pure(n_points: int) -> list:
    """numpy なしの純 Python 版"""
    rng = random.Random(42)
    points = []
    lng_range = BOUNDS["maxLng"] - BOUNDS["minLng"]
    lat_range = BOUNDS["maxLat"] - BOUNDS["minLat"]

    for _ in range(n_points):
        lng = BOUNDS["minLng"] + rng.random() * lng_range
        lat = BOUNDS["minLat"] + rng.random() * lat_range

        if is_in_water(lng, lat):
            points.append({
                "position": [round(lng, 6), round(lat, 6), round(rng.uniform(-0.5, 0.5), 2)],
                "classification": CLASSIFICATION["WATER"],
                "intensity": rng.randint(5000, 15000),
            })
        else:
            bh = get_building_height(lng, lat)
            if bh > 0:
                z = rng.uniform(0, bh)
                points.append({
                    "position": [round(lng, 6), round(lat, 6), round(z, 2)],
                    "classification": CLASSIFICATION["BUILDING"],
                    "intensity": rng.randint(40000, 60000),
                })
            elif is_in_park(lng, lat):
                h = rng.uniform(3, 15)
                points.append({
                    "position": [round(lng, 6), round(lat, 6), round(h, 2)],
                    "classification": CLASSIFICATION["HIGH_VEGETATION"] if h > 8 else CLASSIFICATION["LOW_VEGETATION"],
                    "intensity": rng.randint(10000, 30000),
                })
            else:
                points.append({
                    "position": [round(lng, 6), round(lat, 6), round(rng.uniform(0, 1), 2)],
                    "classification": CLASSIFICATION["GROUND"],
                    "intensity": rng.randint(30000, 50000),
                })

    return points


def main():
    parser = argparse.ArgumentParser(description="PLATEAU-like synthetic point cloud generator")
    parser.add_argument("--points", type=int, default=80000, help="Number of points to generate")
    parser.add_argument(
        "--output",
        default=os.path.join(os.path.dirname(__file__), "../frontend/public/data/sample_pointcloud.json"),
        help="Output JSON file path",
    )
    args = parser.parse_args()

    print(f"Generating {args.points:,} points ...")
    if HAS_NUMPY:
        points = generate_points_numpy(args.points)
    else:
        points = generate_points_pure(args.points)

    # maxAlt を実際のデータから更新
    if points:
        actual_max_alt = max(p["position"][2] for p in points)
        BOUNDS["maxAlt"] = round(actual_max_alt, 1)

    data = {
        "id": "yokohama-minato-mirai-01",
        "name": "横浜市みなとみらい地区（合成データ）",
        "bounds": BOUNDS,
        "source": "合成データ（PLATEAU形式サンプル）",
        "points": points,
    }

    out_path = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    print(f"Writing {len(points):,} points to {out_path} ...")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

    size_mb = os.path.getsize(out_path) / 1024 / 1024
    print(f"Done! File size: {size_mb:.1f} MB")


if __name__ == "__main__":
    main()
