# uploadScrollApi モジュール設計仕様書（SPEC.md）

## 1. 概要と目的
Devハブの絵巻アップロード／検証API（`src/pages/api/dev/upload-scroll.js`）における、YAML生成・パース、スキーマ／多言語検証、純粋メタデータ変換、ローカル配信I/O の責務を分離したバックエンドモジュール群です。

* **リファクタリング目的**: 自作正規表現YAMLパーサー廃止・検証ゲート強化・変換ロジックの純粋関数化
* **構成ファイル数**: 6ファイル（APIハンドラー本体 1 + 内部モジュール 5）
* **制約事項**: 循環参照の排除（単方向依存の維持）および既存API入出力仕様・出力JSON構造の完全互換

---

## 2. ファイル構成と責務一覧（4層）

| # | ファイルパス | 行数目安 | 層・主な責務 | 依存先（Import） |
| :---: | :--- | :---: | :--- | :--- |
| — | `src/pages/api/dev/upload-scroll.js` | ~480行 | HTTP受付・画像デコード・オーサリング書き出し・422検証ゲート・パイプライン制御 | `yamlCodec.js`, `scrollValidator.js`, `localVerification.js`, `runScrollPipeline` |
| ① | `src/libs/dev/uploadScrollApi/yamlCodec.js` | ~220行 | YAMLシリアライズ＋`PyYAML`（`yaml.safe_load`）によるパース一本化 | Node標準 (`fs`, `path`, `child_process`) |
| ② | `src/libs/dev/uploadScrollApi/scrollValidator.js` | ~120行 | `metadata` / `scenes` 必須・型チェック、多言語推奨フィールドの warnings 抽出（純粋） | なし |
| ③ | `src/libs/dev/uploadScrollApi/scrollTransformer.js` | ~220行 | `metaJson` / `chapters` / `textEntries` / `sceneText`・`keyword` 正規化（純粋） | `panelsPipeline.js` |
| ④ | `src/libs/dev/uploadScrollApi/localVerification.js` | ~320行 | 画像コピー・寸法読み取り・JSON書き出し（I/O）。変換は transformer に委譲 | `scrollTransformer.js`, `panelsPipeline.js` |
| — | `src/libs/dev/uploadScrollApi/panelsPipeline.js` | ~225行 | 2階層（scenes + panels）正規化・viewer chapters / emakis 構築 | Node標準 (`fs`) ※他モジュール依存なし |

---

## 3. 依存関係図（単方向アーキテクチャ）

```mermaid
graph TD
    API["upload-scroll.js<br/>(HTTP / 422 gate / I/O write)"]
    YAML["yamlCodec.js<br/>① YAML serialize + PyYAML parse"]
    VAL["scrollValidator.js<br/>② schema & i18n gate"]
    XF["scrollTransformer.js<br/>③ pure meta/text transform"]
    LOCAL["localVerification.js<br/>④ local delivery I/O"]
    PANELS["panelsPipeline.js<br/>(2-tier scenes/panels)"]

    API --> YAML
    API --> VAL
    API --> LOCAL
    LOCAL --> XF
    LOCAL --> PANELS
    XF --> PANELS
```

* `scrollValidator.js` / `yamlCodec.js` / `panelsPipeline.js` は内部他モジュールに依存しない独立モジュール。
* `panelsPipeline.js` の画像寸法ヘルパーは同ファイル内で自己完結（`localVerification.js` への逆依存なし）。

---

## 4. 各モジュールの主要エクスポート

### 4.1 yamlCodec.js（①）
* **シリアライズ**: `yamlQuote`, `yamlScalar`, `yamlLine`, `serializeYamlValue`, `serializeYamlObjectBody`, `serializeYamlObject`, `serializeScene`, `buildScrollConfigYaml`
* **識別子抽出**: `extractScrollIdFromRawYaml`, `extractTitleenFromRawYaml`
* **パース**: `parseYamlViaPyYaml`, `readScrollConfigForLocal`（`/usr/bin/python3` + `yaml.safe_load` → JSON。ルート `originalStructure` を任意で返却）

### 4.2 scrollValidator.js（②）
* `validateScrollConfig(metadata, scenes, panels)` → `{ errors, warnings }`
* **errors（HTTP 422）**: `title` / `titleen` 欠損、`scenes` 空、`scenes[].range` 不正
* **warnings（レスポンス・stdout）**: `title_en`, `sourceImageen`, `sourceAuthoren`, `descen`, `keywords[].nameen`, `scenes[].titleen`, `scenes[].text.desc` / `descen`

### 4.3 scrollTransformer.js（③）
* `sceneTextFields`, `normalizeSceneText`, `normalizeKeyword`
* `buildChapters`, `buildMetaJson`, `buildScrollTextEntries`, `hasScrollTextContent`, `resolvePanelsConfig`
* 出力キー契約: `bayeux_tapestry.json` / `papyrus_of_hunefer` 互換（`title_en`, `sourceImageen`, `sourceAuthoren`, `sceneText` boolean, `keyword` オブジェクト配列）
* **配置図（`originalStructure`）**: `scroll_config.yaml` ルート直下（`metadata` 内ではない）にあれば、`readScrollConfigForLocal` → `executeLocalVerification` → `buildMetaJson` 経由で `scroll-metadata/scrolls/{titleen}.json` 直下に透過出力。未指定時はキーを出さず既存作品に影響しない。本番 `scripts/sync_all.py` の `build_emaki_entry` も同ルートを `entry.originalStructure` に反映。

### 4.4 localVerification.js（④）
* **I/O**: `copyScrollImagesToPublicDev`, `defaultLocalThumbPublicPath`, `patchMetadataJsonDeliveryLocal`, `applyLocalDeliveryToSyncedMetadata`, `readImageDimensionsFromBuffer`, `readImageDimensions`, `listSortedScrollImages`, `executeLocalVerification`
* **再エクスポート**: `sceneTextFields`（互換）

### 4.5 panelsPipeline.js
* `getPanelsConfig`, `buildViewerChapters`, `buildPanelsForViewer`, `sceneFirstGlobalIndex`, `panelSlotMetadata`, `buildEmakisForPanelsLocal`

---

## 5. メンテナンス指針
* YAMLフィールド追加時: `yamlCodec` シリアライザ、`scrollValidator`、`scrollTransformer` / `panelsPipeline` のマッピングを同期更新。
* 本番同期との整合: `panelsPipeline` 出力は `scripts/sync_scroll.py` の `build_emakis_for_panels` と同一契約。
* `upload-scroll.js` 内の `ensureR2CanaryTitle` 参照は既存コードのため、R2カナリア改修時に別途整理。
