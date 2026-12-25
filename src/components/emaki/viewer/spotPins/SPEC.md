# SpotPins モジュール仕様

絵巻ビューア上の名所スポットピン（アノテーション）オーバーレイ。親 `section`（`position: relative`）内に x/y%（スライス左上原点）でタグを重ねる。

**公開コンポーネント:** `SpotPins.jsx`（閲覧）・`SpotEditLayer.jsx`（開発編集）

---

## 1. ファイル構成

```mermaid
graph TD
  SpotPins["SpotPins.jsx<br/>閲覧専用（表示・選択・いいね）"]
  EditLayer["SpotEditLayer.jsx<br/>?edit 時のみ（配置面・編集ピン・オーバーレイ）"]
  Editor["useSpotPinsEditor.js<br/>編集状態・ドラッグ・削除ハンドラ"]
  Layout["useSpotLayout.js<br/>レイアウト計算"]
  EditOverlay["SpotEditOverlay.jsx<br/>rect リサイズ・十字ドラッグ・配置ドラフト"]
  SaveBar["SpotPinsEditSaveBar.jsx<br/>編集ツールバー（ポータル）"]
  Store["spotPinsEditStore.js<br/>編集 SSOT（pendingUpdates 等）"]
  SaveClient["spotPinsSaveClient.js<br/>API 保存・JSON パス・構造化ログ"]
  Popup["SpotPlaceNamePopup.jsx<br/>スポット名所選択 UI"]
  QuizPick["SpotQuizTargetPicker.jsx<br/>クイズ設問選択 UI"]
  Preset["rakuchuSpotPreset.js<br/>洛中洛外図プリセット"]
  Resolver["resolveScrollSpotConfig.js<br/>作品別 spot 設定リゾルバ"]
  Geo["spotPinsGeometry.js<br/>計算・定数"]
  EditGeo["spotEditGeometry.js<br/>編集座標・リサイズ純関数"]
  DragHook["useSpotDragResize.js<br/>移動・リサイズポインタ"]

  SpotPins --> Layout
  SpotPins --> Geo
  EditLayer --> Editor
  EditLayer --> Layout
  EditLayer --> Geo
  EditLayer --> EditOverlay
  EditLayer --> SaveBar
  Editor --> Store
  EditOverlay --> Store
  EditOverlay --> EditGeo
  EditOverlay --> DragHook
  DragHook --> EditGeo
  DragHook --> Store
  EditOverlay --> Popup
  EditOverlay --> QuizPick
  SaveBar --> Store
  SaveBar --> SaveClient
  SaveClient --> Store
  Popup --> Store
  SpotPins --> AppContext["@/context/AppContext"]
  EditLayer --> AppContext
  SpotPins --> Styles["spotPinsStyles.js / globals.css (.sp-*)"]
  EditLayer --> Styles
  Resolver --> Preset
  Resolver -.->|"ZoomLayer / SwitcherEmaki / EmakiConteiner"| SpotPins
  Resolver -.->|"編集モード時のみ並列"| EditLayer
```

---

## 2. 責務一覧

| 層 | ファイル | 責務 | 主要な公開 API |
|----|----------|------|----------------|
| **閲覧専用** | `../SpotPins.jsx` | 本番・通常閲覧のピン描画・選択・いいね。`spots` を `useSpotLayout` で計測表示。編集クエリ時はマウントしない（親は `SpotEditLayer` を並列配置） | **Props:** `spots`, `linkId`, `zoomScale`, `sliceIndex`, `getSpotKindClass`, …<br/>**Export:** `export default SpotPins` |
| **編集専用レイヤ** | `SpotEditLayer.jsx` | `?editSpots=1` / `?editQuiz=1` 時のみ。`position:absolute; inset:0` で全面ヒット面、`useSpotPinsEditor`・編集ピン・`SpotEditOverlay`・`SpotPinsEditSaveBar` を統合 | **Props:** `SpotPins` と同等（`masterSpots`, `slugOverride`, `apiEndpoint`, `isPanorama` 等） |
| **編集ロジック（フック）** | `useSpotPinsEditor.js` | development + 編集クエリ時。ストア購読・`mergedSpots` 合成・ドラッグ／削除。`SpotEditLayer` のみが利用 | `useSpotPinsEditor` |
| **レイアウト** | `useSpotLayout.js` | スライス要素とオーバーレイの座標同期、リサイズ・`zoomScale` に追従するレイアウト実測 | `useSpotLayout`（section 参照・ピン座標用メトリクス等） |
| **状態（SSOT）** | `spotPinsEditStore.js` | 未保存差分（`pendingUpdates`）、配置モード（`placeMode`）、編集種別 `editModeType: "spot" \| "quiz"`、直近配置クリック（`lastPlaceClick`）を slug 単位で保持・Pub-Sub 通知。API 通信は持たない | `getEditModeType`, `setEditModeType`, `ensurePlaceModeOnEditEnter`, `reportPlaceClick`, `registerQuizTargetPlacement`, `mergePendingUpdate`, … |
| **API 保存** | `spotPinsSaveClient.js` | pending を spot / quiz に分割し `POST`、成功時 `clearPendingForSlug`。開発時は `console.groupCollapsed('[spotPinsSave]')` と JSON 相対パスを出力 | `savePendingUpdatesToApi`, `scrollMetadataJsonPath`, `quizManagedJsonPath` |
| **計算・定数** | `spotPinsGeometry.js` | バッジ余白、エッジマージン、スライス画像名抽出、フォールバックオフセット、slug 解決、transform-origin | `BADGE_GAP`, `EDGE_MARGIN`, `extractSliceImageName`, `fallbackOffset`, `getSlugFromPath`, `transformOriginFor` |
| **編集ジオメトリ** | `spotEditGeometry.js` | 編集専用のリサイズ・保存パッチ組み立て。**パノラマ↔スライス % 変換は `emakiCameraEngine` に委譲** | `computeBottomRightResize`, `panoramaStorePatch`, `buildSpotCommitPayload`, `resolveCrossSliceTarget` |
| **編集ポインタ** | `useSpotDragResize.js` | 十字／枠ドラッグの掴みオフセット、リサイズ、ドロップ時 `commitSpotTransform` → `mergePendingUpdate` | `useSpotDragResize`, `makeAnchorHandlers`, `makeRectFrameHandlers`, `makeResizeHandlers` |
| **設定リゾルバ** | `resolveScrollSpotConfig.js` | `data` から `usePanoramaStrip` / `masterSpots` / `getSpotKindClass` を解決。ビューア親はここだけ import する | `resolveScrollSpotConfig(data)` |
| **プリセット（洛中洛外のみ）** | `rakuchuSpotPreset.js` | 洛中洛外向け名所マスター・種別スタイル。`resolveScrollSpotConfig` 経由でのみ `SpotPins` へ届く | `DEFAULT_SPOT_MASTERS`, `getRakuchuSpotKindClass` |
| **UI 表示（編集オーバーレイ）** | `SpotEditOverlay.jsx` | 編集 UI の宣言的描画。ポインタ処理は `useSpotDragResize` に委譲 | **Props:** `SpotEditLayer` から委
| **UI 表示** | `SpotPlaceNamePopup.jsx` | **スポットバッジ編集**モード時の配置クリック用（マスター選択 / 手入力） | `masterSpots`, store `registerNewSpot` |
| **UI 表示** | `SpotQuizTargetPicker.jsx` | **クイズ枠編集**モード時の配置クリック用（Q1〜Qn 選択・配置済/未配置表示） | `quizQuestions`, store `registerQuizTargetPlacement` |
| **UI 表示（編集ツールバー）** | `SpotPinsEditSaveBar.jsx` | モード切替（スポット / クイズ）・配置 ON/OFF・モード別ガイド文言・一括保存・破棄 | `slugOverride`, `apiEndpoint`；文言は `common.json` `viewer.spotEditDev` |

---

## 3. データフロー（開発編集 `?editSpots=1` / `?editQuiz=1`）

前提: `NODE_ENV === "development"` かつ URL クエリ `editSpots=1` または `editQuiz=1`（`useSpotEditQueryMode`）。slug は `slugOverride` または `getSlugFromPath(router.asPath)`。

### 3.1 モード判定 → 配置クリック（人間が画面上で追えるポイント）

| 段階 | 判定・処理 | 主担当 | 画面 / コンソール |
|------|------------|--------|-------------------|
| 1 | クエリ `editSpots=1` → `editModeType=spot`、`editQuiz=1` → `quiz` | `SpotEditLayer` + `useSpotEditQueryMode` | 保存バー左バッジ（spot / quiz） |
| 2 | 編集開始で `ensurePlaceModeOnEditEnter()` → `placeMode=ON`（既定） | `spotPinsEditStore`（`claimEditBarHost` / フック） | バー「配置 ON」・レイヤ `cursor: crosshair` |
| 3 | 編集時は **全巻ストリップ上に `SpotEditLayer` 1 枚のみ**（`EmakiConteiner` 非ズーム時・`ZoomLayer` ズーム時）。`buildPanoramaSpots` の全巻 `%` が正本。`SwitcherEmaki` へはマウントしない | `EmakiConteiner.js` / `ZoomLayer.jsx` | verify 行 `layer:panorama` |
| 4 | `placeDraft==null` かつ `placeMode=ON` → `SpotEditLayer` 内 `inset:0` ヒット面 | `SpotEditLayer.jsx` + `useSpotPinsEditor` | 十字カーソル・クリック後ピッカー |
| 5 | クリック座標 % 算出 → `reportPlaceClick` → `setPlaceDraft` | `useSpotPinsEditor.commitPlaceDraftFromPointer` | バー `click: x% / y% @ layer`、コンソール `[spotPins] place click` |
| 6 | ピッカー確定 → `registerNewSpot` / `registerQuizTargetPlacement` → pending、`placeMode` 再 ON | `SpotEditOverlay` + Store | 赤枠仮描画・pending 件数 |
| 7 | Save all → `spotPinsSaveClient.savePendingUpdatesToApi` | `SpotPinsEditSaveBar` | バー `last save · JSON パス`、コンソール `[spotPinsSave]` |

```mermaid
flowchart LR
  Q["URL ?editSpots=1 / ?editQuiz=1"]
  M["editModeType spot|quiz"]
  P["placeMode ON 既定"]
  L["SpotEditLayer 全面 1 枚"]
  C["十字クリック x%, y%"]
  D["placeDraft + ピッカー"]
  R["pendingUpdates Store"]
  S["spotPinsSaveClient POST"]
  J["scroll-metadata / quiz/managed JSON"]

  Q --> M --> P --> L --> C --> D --> R --> S --> J
```

## 3.2 シーケンス（スポット名所・`?editSpots=1`）

前提: `NODE_ENV === "development"` かつ URL クエリ `editSpots=1`。slug は `slugOverride` または `getSlugFromPath(router.asPath)`。

```mermaid
sequenceDiagram
  actor Dev as 開発者
  participant EditLayer as SpotEditLayer.jsx
  participant Editor as useSpotPinsEditor.js
  participant Overlay as SpotEditOverlay.jsx
  participant Store as spotPinsEditStore
  participant Popup as SpotPlaceNamePopup
  participant SaveBar as SpotPinsEditSaveBar
  participant SaveClient as spotPinsSaveClient
  participant API as /api/dev/update-spot

  Dev->>EditLayer: ?editSpots=1 でビューア表示
  EditLayer->>Editor: useSpotPinsEditor 初期化
  Editor->>Store: subscribe（editModeType / placeMode / pendingUpdates / discard）
  EditLayer->>EditLayer: Overlay・SaveBar・配置面をマウント

  Dev->>Overlay: ドラッグ / rect リサイズ / 配置クリック
  Overlay->>Store: mergePendingUpdate（座標・rect 等）
  Dev->>EditLayer: 編集ピン移動・削除
  EditLayer->>Editor: 移動・削除ハンドラ
  Editor->>Store: mergePendingUpdate / 削除反映

  Store-->>Editor: 更新通知
  Store-->>EditLayer: 単一統合レイヤが mergedSpots 同期

  Dev->>Popup: 名所マスターから選択（新規配置）
  Popup->>Store: mergePendingUpdate（id・座標）

  Dev->>SaveBar: 一括保存
  SaveBar->>Store: subscribePendingUpdates の差分取得
  SaveBar->>SaveClient: savePendingUpdatesToApi
  SaveClient->>API: POST（apiEndpoint、slug + 更新配列）
  API-->>SaveClient: 成功 / エラー
  SaveClient->>Store: 成功時 clearPendingForSlug
  SaveClient-->>SaveBar: meta（JSON パス・件数）
  Store-->>Editor: discard 通知 → 全スライス再同期
```

### 3.3 クイズ枠（`?editQuiz=1`）の永続化差分

- 配置クリック〜 `SpotQuizTargetPicker` 確定までは 3.1 と同一（`editModeType=quiz`、赤枠は `quizQuestionId` 付きスポット）。
- pending は `registerQuizTargetPlacement` / `markQuizTargetCleared` で Store に蓄積。
- Save all 時、`spotPinsSaveClient` がクイズ分のみ `POST /api/dev/update-quiz-target` → `src/data/quiz/*Quiz.ts`（`quizTargetSourcePath`）。スポット差分が混在する場合は spot API も続けて呼ぶ。
- クイズ・スポットとも編集 UI の座標は **全巻ストリップ基準の `{ x, y, w, h }`**。`emakis[].spots` へ保存するときは `update-spot.js` が全巻 `x%` から `sliceIndex` とスライス内 `%` を一度だけ解決する。

---

## 4. 汎用利用ガイド（他絵巻・他コンテンツ）

`SpotPins.jsx` は作品非依存。閲覧はスライス単位（`SwitcherEmaki` / `ZoomLayer`）。編集は `buildPanoramaSpots` → 全巻 `%` の `panoramaSpots` を `EmakiConteiner`（非ズーム）または `ZoomLayer`（ズーム）で **`SpotEditLayer` 1 枚**に渡す。

### 基本配置（閲覧: スライス / 編集: 統合レイヤ）

```jsx
import SpotPins from "@/components/emaki/viewer/SpotPins";
import SpotEditLayer from "@/components/emaki/viewer/spotPins/SpotEditLayer";
import { resolveScrollSpotConfig } from "@/components/emaki/viewer/spotPins/resolveScrollSpotConfig";
import { useSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";

const spotConfig = resolveScrollSpotConfig(data);
const { isEditSpotsMode } = useSpotEditQueryMode();

// 閲覧: スライス上（SwitcherEmaki 等）
{spotsForThisSlice?.length ? (
  <SpotPins
    spots={spotsForThisSlice}
    linkId={scrollLinkId}
    sliceIndex={sliceIndex}
    zoomScale={zoomScale}
    getSpotKindClass={spotConfig.getSpotKindClass}
  />
) : null}

// 編集: 全巻ストリップ 1 枚（EmakiConteiner / ZoomLayer のみ）
{isEditSpotsMode ? (
  <SpotEditLayer
    spots={panoramaSpots}
    isPanorama
    linkId={panoramaLinkId}
    zoomScale={zoomScale}
    data={data}
    masterSpots={spotConfig.masterSpots}
    getSpotKindClass={spotConfig.getSpotKindClass}
  />
) : null}
```

未指定時の `SpotPins` デフォルトは `masterSpots=[]` / `getSpotKindClass=undefined`（手入力フォーム即開き・種別クラスなし）。

### 汎用 Props

| Prop | 型 | デフォルト | 用途 |
|------|-----|----------|------|
| `masterSpots` | 配列 | `[]` | 編集モードの名所候補。作品別解決は `resolveScrollSpotConfig`。 |
| `getSpotKindClass` | `function \| undefined` | `undefined` | `(spot, styles) => string`。洛中洛外のみリゾルバが `getRakuchuSpotKindClass` を返す。 |
| `slugOverride` | `string` | 未定義 | メタ JSON / API の scroll slug を URL から取れない場合に明示指定。SaveBar・store のキーにも使用。 |
| `apiEndpoint` | `string` | `"/api/dev/update-spot"` | 開発用一括保存先。別プロジェクト用エンドポイントに差し替え可能。 |

### 種別スタイル（`getSpotKindClass`）

- **未指定:** 種別用 CSS Module クラスを付けない（汎用最小表示）。
- **関数:** 返したクラス名をピン `button` に付与。洛中洛外は `getRakuchuSpotKindClass` を渡す。
- **`null`:** 種別クラスを付けない（最小表示）。

### 後方互換

- Props 名は上記のとおり。**export 名は `SpotPins`（default）のみ。**
- 洛中洛外プリセットは `resolveScrollSpotConfig` → `rakuchuSpotPreset.js` のみ。`SpotPins` 本体に作品既定値はない。
- 本番ビルドでは `editSpots` クエリがあっても `isEditMode` は development 限定のため、編集 UI は本番に出ない。

### 他コンテンツチェックリスト

1. スポット JSON 形式を既存 `spots` エントリ（`id`, `name`, `x`, `y`, …）に合わせる。
2. `masterSpots` に編集用候補一覧を渡す（開発時のみ参照）。
3. 保存 API が `slug` + 更新配列を受け取れることを確認し、必要なら `apiEndpoint` を変更。
4. URL が `[slug]` パターンでない場合は `slugOverride` を必須化。

---

## 5. 編集オーバーレイの座標・ポインタ仕様（`spotEditGeometry` / `useSpotDragResize`）

| 操作 | 挙動 |
|------|------|
| **右下リサイズ** | 枠の左上（中心 − 半幅/半高）を固定。`minW` はパノラマ 0.3%・通常 2%、`minH` 1.5%。右下ハンドルはポインタに 1:1 追従（中心基準 2 倍伸びは廃止）。 |
| **枠・十字移動** | ポインタダウン時の `(pointer − spot中心)` をオフセット保持し、ドラッグ中も枠がカーソル下に飛ばない。 |
| **パノラマ保存** | `spot.stripBounds` ありは `stripLocalPercentToPanoramaPercent`（`emakiCameraEngine`）。全幅 RTL ストリップは `stripLayerPercentToPanoramaPercent`。表示側は `panoramaPercentToStripLocalWithBounds` / `buildPanoramaLayout`+`getSliceStripBounds`。`panels` 系は strip % を `round2` でそのまま保存。 |
| **確定** | `onPointerUp` の patch 生成は `buildSpotCommitPayload` → `commitSpotTransform` に一元化。 |