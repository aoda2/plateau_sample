# PLATEAU ビューア

横浜市の [Project PLATEAU](https://www.mlit.go.jp/plateau/) 3D 都市モデルを、Mapbox GL JS + deck.gl で可視化する Web アプリケーションです。

## 機能

| タブ | 機能 |
|---|---|
| **点群ビューア** | LAS 点群を `PointCloudLayer` で WebGL レンダリング。標高別 / 分類別 / 輝度別カラーリング |
| **建物ポリゴン** | CityGML の建物フットプリントを `GeoJsonLayer` で押し出し 3D 表示。高さ別グラデーション |
| **道路表示** | 建物ポリゴンタブのチェックボックスで道路サーフェスを重ねて表示 |

共通機能：昼景 / 夜景 / 高度強調プリセット、ホバーツールチップ、3D ナビゲーション

## スタック

- **フロントエンド**: Next.js 14 (App Router) + TypeScript
- **地図**: [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) v3
- **レンダリング**: [deck.gl](https://deck.gl/) v9（`PointCloudLayer`, `GeoJsonLayer`）+ `@deck.gl/mapbox`
- **データ処理**: Python 3（`data_processor/`）

## セットアップ

### 1. Mapbox トークンを取得

[Mapbox アカウント](https://account.mapbox.com/access-tokens/) からパブリックトークンを取得します。

### 2. 環境変数を設定

```bash
cp frontend/.env.local.example frontend/.env.local
# .env.local を編集して NEXT_PUBLIC_MAPBOX_TOKEN を設定
```

### 3. 依存パッケージをインストール

```bash
cd frontend
npm install
```

### 4. データを準備（いずれかの方法）

#### A. 合成サンプルデータで試す（PLATEAU データ不要）

```bash
cd data_processor
python3 generate_sample.py --points 80000
# → frontend/public/data/sample_pointcloud.json が生成される
```

#### B. PLATEAU 実データを使う（推奨）

1. [geospatial.jp](https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2023) から横浜市データセットをダウンロード

2. Python ライブラリをインストール:

```bash
cd data_processor
pip3 install -r requirements.txt
```

3. **点群データ（LAS）→ JSON 変換**（点群ビューアタブ用）:

```bash
# LAS ファイルを配置後（EPSG:6677 日本平面直角第9系として自動変換）
python3 citygml_to_json.py \
  --input /path/to/points.las \
  --output ../frontend/public/data/yokohama.json
```

4. **建物ポリゴン（CityGML）→ GeoJSON 変換**（建物ポリゴンタブ用）:

```bash
python3 citygml_to_geojson.py \
  --input /path/to/udx/bldg/ \
  --output ../frontend/public/data/yokohama_buildings.json
```

5. **道路ポリゴン（CityGML）→ GeoJSON 変換**（道路表示用）:

```bash
python3 citygml_to_geojson.py \
  --input /path/to/udx/tran/ \
  --output ../frontend/public/data/yokohama_roads.json \
  --type road
```

### 5. 開発サーバーを起動

```bash
cd frontend
npm run dev
# → http://localhost:3000
```

## ディレクトリ構成

```
plateau_sample/
├── frontend/                   # Next.js アプリ
│   ├── src/
│   │   ├── app/                # App Router（layout.tsx, page.tsx）
│   │   ├── components/
│   │   │   ├── MapView.tsx         # 点群ビュー（Mapbox + PointCloudLayer）
│   │   │   ├── BuildingView.tsx    # 建物・道路ビュー（GeoJsonLayer）
│   │   │   ├── ControlPanel.tsx    # 左サイドバー（タブ切替含む）
│   │   │   ├── PresetToolbar.tsx   # 昼景/夜景/高度強調プリセット
│   │   │   ├── Legend.tsx          # 点群カラー凡例
│   │   │   ├── Tooltip.tsx         # 点群ホバーツールチップ
│   │   │   └── BuildingTooltip.tsx # 建物ホバーツールチップ
│   │   ├── hooks/
│   │   │   ├── usePointCloud.ts    # 点群 JSON フェッチ
│   │   │   └── useBuildings.ts     # 建物・道路 GeoJSON フェッチ
│   │   ├── lib/
│   │   │   ├── constants.ts        # エリア設定、ビュープリセット
│   │   │   └── colorUtils.ts       # 標高/分類/輝度カラーマッピング
│   │   └── types/
│   │       ├── pointCloud.ts       # 点群・エリア・プリセット型定義
│   │       └── building.ts         # 建物・道路・ツールチップ型定義
│   ├── public/data/            # 変換済み JSON（.gitignore で除外）
│   │   ├── sample_pointcloud.json  # 合成サンプルデータ（git 管理）
│   │   ├── yokohama.json           # LAS 変換済み点群         ← 要生成
│   │   ├── yokohama_buildings.json # CityGML 変換済み建物     ← 要生成
│   │   └── yokohama_roads.json     # CityGML 変換済み道路     ← 要生成
│   └── .env.local.example      # 環境変数テンプレート
└── data_processor/             # Python データ変換スクリプト
    ├── citygml_to_json.py      # CityGML(.gml) / LAS(.las/.laz) → 点群 JSON
    ├── citygml_to_geojson.py   # CityGML bldg/tran → 建物・道路 GeoJSON
    ├── generate_sample.py      # 合成点群データ生成
    └── requirements.txt        # Python 依存ライブラリ
```

## データ形式

### 点群 JSON（`usePointCloud` が読み込む形式）

```json
{
  "id": "string",
  "name": "string",
  "bounds": { "minLng": 0, "maxLng": 0, "minLat": 0, "maxLat": 0, "minAlt": 0, "maxAlt": 0 },
  "source": "PLATEAU LAS",
  "points": [
    { "position": [lng, lat, alt], "classification": 6, "intensity": 30000 }
  ]
}
```

### 建物・道路 GeoJSON（`GeoJsonLayer` が直接読み込む形式）

```json
{
  "type": "FeatureCollection",
  "metadata": { "name": "string", "count": 0, "bounds": { ... } },
  "features": [
    {
      "type": "Feature",
      "id": "bldg_xxx",
      "geometry": { "type": "Polygon", "coordinates": [[[lng, lat], ...]] },
      "properties": { "height": 50.0, "usage": "411" }
    }
  ]
}
```

## 座標系について

PLATEAU 横浜市データは以下の座標系で配布されています：

| データ種別 | 座標系 | 変換方法 |
|---|---|---|
| LAS 点群 | EPSG:6677（日本平面直角第9系）| `pyproj` で WGS84 に変換 |
| CityGML | EPSG:6697（JGD2011 3D 地理座標）| 座標順（lat, lng）を swap して直接使用 |

## ライセンス・データクレジット

- **PLATEAU データ**: 国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/)（[利用規約](https://www.mlit.go.jp/plateau/site-policy/)）
- **Mapbox**: [Mapbox 利用規約](https://www.mapbox.com/legal/tos)
- **deck.gl**: MIT License
