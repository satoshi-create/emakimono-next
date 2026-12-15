# 開発ツール統合仕様（`/dev` 集約）

## 概要

絵巻本番ビューア（`src/pages/[slug].js`）とは分離し、**メタデータ整備・座標編集・R2 アップロード**などの作業用 UI を `NODE_ENV === "development"` のときだけ使えるように集約する。

| レイヤ | 配置方針 |
|--------|----------|
| ビューア上オーバーレイ（スポットピン・編集モード） | `src/components/emaki/viewer/spotPins/` に維持（本番コードパスと同居、クエリで ON） |
| 開発ハブ・独立画面 | `src/pages/dev/*` |
| 開発専用 React 部品 | `src/components/dev/` |
| 開発専用ロジック・定数 | `src/libs/dev/`（本書）および関連 `src/libs/scroll-pipeline/` |
| 開発専用 API | `src/pages/api/dev/*` |

各 `src/pages/dev/*` は `getServerSideProps` で `NODE_ENV !== "development"` 時に `notFound: true` を返し、本番デプロイではルート自体を露出しない。

---

## ツール・URL・責務一覧

| URL / 契約 | 実装（主） | 責務 |
|------------|------------|------|
| `/dev` | `src/pages/dev/index.js` | 開発ツールハブ。共有スラッグ入力、各ツールへの導線、`noindex` |
| `/dev/upload-scroll` | `src/pages/dev/upload-scroll.js` + `src/libs/dev/uploadScroll/*` + `src/hooks/dev/*` + `src/components/dev/uploadScroll/*` | YAML・スライス・ローカル検証・R2 同期 UI（責務分離後の構成は下記「`/dev/upload-scroll` アーキテクチャ」） |
| `/dev/spot-picker` | `src/pages/dev/spot-picker.js` | CSV ベースのスポット座標ピッカー（旧スタンドアロン HTML の Next 移植） |
| `/dev/spots` | `src/pages/dev/spots.js` + `src/hooks/dev/useDevSpots.js` + `src/components/dev/spots/*` | 全作品スポットの横断検索・新規追加・削除・6言語（名称・解説）一括編集 |
| `/{slug}?editSpots=1` | ビューア + `spotPins/` + dev API | ビューア上でスポット・クイズ枠をドラッグ編集し、開発 API 経由で JSON 更新 |
| `/{slug}?ebikiPicker=1` | ビューア + `src/components/dev/`（Ebiki ピッカー） | 絵引エリア座標の取得・調整 |
| `POST /api/dev/upload-scroll` | `src/pages/api/dev/upload-scroll.js` | `mode: "local" \| "r2"` — ローカル `scrolls/` 書込または R2 本番同期（development 限定） |
| `POST /api/dev/delete-scroll` | `src/pages/api/dev/delete-scroll.js` | 開発環境専用の絵巻アセット一括削除（ローカル／R2） |
| `GET /api/dev/spots` | `src/pages/api/dev/spots.js` + `src/libs/dev/spots/spotCatalogAggregator.js` | 全作品スポットカタログの集約取得（development 限定） |
| `POST /api/dev/update-spot` | `src/pages/api/dev/update-spot.js` | スポット座標・メタのファイル更新（`/dev/spots` からも新規追加・一括保存・削除で利用） |
| `POST /api/dev/update-quiz-target` | `src/pages/api/dev/update-quiz-target.js` | クイズ枠座標のファイル更新 |

**ストレージ（参照先の例）:** `src/data/scroll-metadata/`, `src/data/scroll-texts/`, ローカル `scrolls/{titleen}/`, Cloudflare R2（画像）。パイプライン詳細は `src/libs/scroll-pipeline/SPEC.md`（FS 境界: `scrollMetadataFs.ts`）。

---

## `/dev/upload-scroll` アーキテクチャ（責務分離後）

### ファイル構成・責務一覧

| パス | 責務 |
|------|------|
| `src/pages/dev/upload-scroll.js` | メインコンテナ。開発 SSR ガード、`useScrollFormState` / `useScrollSlicer` / `useScrollUploadSubmit` の配線、子セクション UI オーケストレーション |
| `src/libs/dev/uploadScroll/sliceGeometry.ts` | 画像・`File` 変換、スライス座標計算、Canvas による JPEG スライス生成 |
| `src/libs/dev/uploadScroll/yamlValidator.ts` | `scroll_config.yaml` バリデーション、メタ抽出、検証用定数 |
| `src/hooks/dev/useScrollFormState.js` | テンプレート読込・YAML/画像 D&D 状態・リアルタイムバリデーション |
| `src/hooks/dev/useScrollSlicer.js` | スライス状態、カット操作、プレビュー Object URL の生成・解放 |
| `src/hooks/dev/useScrollUploadSubmit.js` | `sessionStorage` への結果永続化、`POST /api/dev/upload-scroll` 送信、実行ログ管理 |
| `src/components/dev/uploadScroll/YamlConfigSection.js` | Step 1: YAML エディタ・テンプレート選択・事前チェック表示 |
| `src/components/dev/uploadScroll/AutoSlicePanel.js` | Step 2: 長尺元画像スライス UI・カット線プレビュー操作 |
| `src/components/dev/uploadScroll/ThumbCard.js` | シーンサムネイルカード表示 |
| `src/components/dev/uploadScroll/UploadResultBanner.js` | ローカル／R2 実行結果・エラー表示 |
| `src/components/dev/uploadScroll/uploadScrollStyles.js` | アップロード画面専用スタイル定数 |
| `src/pages/api/dev/upload-scroll.js` | `mode: "local" \| "r2"` — ローカル先行検証（`scrolls/`・メタ）または R2 オブジェクト同期 |
| `src/pages/api/dev/delete-scroll.js` | 開発環境限定の一括削除（ローカル成果物・関連 R2 キー） |

### モジュール依存（Mermaid）

```mermaid
graph TD
  Page["pages/dev/upload-scroll.js<br/>メインコンテナ・SSRガード"]
  SliceGeo["libs/dev/uploadScroll/sliceGeometry.ts"]
  YamlVal["libs/dev/uploadScroll/yamlValidator.ts"]
  HookForm["hooks/dev/useScrollFormState.js<br/>テンプレート・YAML/画像状態・RTバリデーション"]
  HookSlicer["hooks/dev/useScrollSlicer.js"]
  HookSubmit["hooks/dev/useScrollUploadSubmit.js"]
  YamlSec["components/dev/uploadScroll/YamlConfigSection.js<br/>Step1 YAML・テンプレート・事前チェック"]
  AutoSlice["components/dev/uploadScroll/AutoSlicePanel.js<br/>Step2 スライス・カット線プレビュー"]
  Thumb["components/dev/uploadScroll/ThumbCard.js"]
  Banner["components/dev/uploadScroll/UploadResultBanner.js"]
  Styles["components/dev/uploadScroll/uploadScrollStyles.js"]
  ApiUp["pages/api/dev/upload-scroll.js<br/>mode: local | r2"]
  ApiDel["pages/api/dev/delete-scroll.js"]
  Pipe["src/libs/scroll-pipeline/"]
  LocalFs["scrolls/ + scroll-metadata"]
  R2["Cloudflare R2"]

  Page --> HookForm
  Page --> HookSlicer
  Page --> HookSubmit
  Page --> YamlSec
  Page --> AutoSlice
  Page --> Thumb
  Page --> Banner
  Page --> Styles
  HookForm --> YamlVal
  YamlSec --> HookForm
  YamlSec --> YamlVal
  AutoSlice --> HookSlicer
  HookSlicer --> SliceGeo
  HookSubmit --> ApiUp
  ApiUp --> Pipe
  ApiUp --> LocalFs
  ApiUp --> R2
  Page -.->|ゴミ箱削除| ApiDel
  ApiDel --> LocalFs
  ApiDel --> R2
```

### データフロー：ローカル検証 → R2 本番同期 → ゴミ箱削除

```mermaid
sequenceDiagram
  actor Op as 運用者
  participant UI as upload-scroll.js
  participant Slicer as useScrollSlicer + sliceGeometry
  participant Submit as useScrollUploadSubmit
  participant API as POST upload-scroll
  participant Del as POST delete-scroll
  participant Local as scrolls/・メタ JSON
  participant R2 as R2

  Op->>UI: YAML 読込・原画アップロード
  UI->>Slicer: カット線・スライス実行
  Slicer-->>UI: プレビュー URL・スライス File
  Op->>UI: ローカル検証（mode: local）
  UI->>Submit: submit(local)
  Submit->>API: multipart POST mode=local
  API->>Local: YAML・画像・パイプライン出力
  API-->>Submit: 結果・ログ
  Submit->>Submit: sessionStorage 保存
  Submit-->>UI: UploadResultBanner 更新
  Op->>UI: R2 本番同期（mode: r2）
  UI->>Submit: submit(r2)
  Submit->>API: POST mode=r2
  API->>R2: オブジェクト PUT
  API->>Local: メタ・キャッシュ更新（必要時）
  API-->>Submit: 同期結果
  Op->>UI: ゴミ箱・一括削除
  UI->>Del: POST delete-scroll
  Del->>Local: 開発用 scrolls/ 等削除
  Del->>R2: 対象キー削除（dev 限定）
  Del-->>UI: 完了
```

---

## 依存関係（Mermaid）

```mermaid
graph TD
  Hub["/dev ハブ<br/>pages/dev/index.js"]
  UploadUI["/dev/upload-scroll"]
  SpotUI["/dev/spot-picker"]
  SpotsUI["/dev/spots<br/>hooks/dev/useDevSpots.js + components/dev/spots/"]
  Viewer["/{slug} ビューア"]
  EditOverlay["?editSpots=1<br/>spotPins/"]
  EbikiOverlay["?ebikiPicker=1<br/>components/dev/"]
  ApiUpload["POST /api/dev/upload-scroll"]
  ApiSpots["GET /api/dev/spots"]
  ApiSpot["POST /api/dev/update-spot"]
  ApiQuiz["POST /api/dev/update-quiz-target"]
  LibDev["src/libs/dev/"]
  LibPipe["src/libs/scroll-pipeline/"]
  MetaFs["scroll-metadata / scroll-texts JSON"]
  R2["R2 オブジェクトストレージ"]

  Hub --> UploadUI
  Hub --> SpotUI
  Hub --> SpotsUI
  Hub --> Viewer
  Viewer --> EditOverlay
  Viewer --> EbikiOverlay
  UploadUI --> ApiUpload
  UploadUI --> LibPipe
  ApiUpload --> LibPipe
  LibPipe --> MetaFs
  LibPipe --> R2
  SpotUI --> LibDev
  SpotUI --> MetaFs
  SpotsUI --> ApiSpots
  SpotsUI --> ApiSpot
  ApiSpots --> LibDev
  ApiSpots --> MetaFs
  EditOverlay --> ApiSpot
  EditOverlay --> ApiQuiz
  ApiSpot --> MetaFs
  ApiQuiz --> MetaFs
  EbikiOverlay --> LibDev
```

---

## スポット座標編集: `/dev/spot-picker` と `?editSpots=1` の役割分担

二重管理・誤用を防ぐため、**データの正本と更新経路が異なる**ことに注意する。

| 観点 | `/dev/spot-picker` | `/{slug}?editSpots=1` |
|------|-------------------|------------------------|
| 画面 | 開発ハブ独立ページ（`src/pages/dev/spot-picker.js`） | 本番絵巻ビューア上オーバーレイ（`spotPins/`） |
| 主用途 | CSV 一括作成・下書き・座標の表計算ワークフロー | ビューア上でドラッグ編集し **本番メタ JSON を直接更新** |
| データ経路 | CSV / ローカル編集 →（手動またはパイプライン）→ `scroll-metadata` へ反映 | `POST /api/dev/update-spot` / `update-quiz-target` → `src/data/scroll-metadata/` 等へ即時書込 |
| 正本の想定 | 作業用バッファ（本番 JSON へマージする前の準備） | **運用上の正本**（鑑賞に使う JSON をその場で更新） |
| クイズ枠 | スポット座標中心（ページ仕様に従う） | スポット＋クイズターゲット枠の両方 |

**運用指針**

1. 本番と同じ座標を「確定」する編集は `?editSpots=1` を優先する。
2. 複数巻・一括下書きは `/dev/spot-picker` で CSV を組み、レビュー後にメタへ取り込む（upload-scroll / 手動 sync と併用可）。
3. 両方で同じ `link_id` を別値で編集しない。取り込み前に diff を確認する。

**関連（絵引座標）:** `?ebikiPicker=1` は絵引 `offset_percent` 用の別契約。ロジックは `src/hooks/dev/useDevEbikiPicker.js`、UI は `src/components/dev/EbikiCoordinatePicker.jsx`。本番オーケストレータは開発フックのみ接続する。

**公開ボード開発ハブ:** `/dev/public-boards` は 4 層分離後 — パース `src/libs/dev/publicBoards/`、状態/API `src/hooks/dev/useDevPublicBoards.js`、UI `src/components/dev/publicBoards/`、ページ `src/pages/dev/public-boards.js`（薄いオーケストレータ）。

---

## レガシー移行・整理済み

| 項目 | 移行前 | 移行後 |
|------|--------|--------|
| 絵引座標ピッカー | ビューア配下に散在していた `EbikiCoordinatePicker.jsx` | `src/components/dev/` に集約し、`?ebikiPicker=1` でビューアから起動 |
| CSV スポットピッカー | `tools/spot_picker.html`（スタンドアロン） | `src/pages/dev/spot-picker.js`（`/dev/spot-picker`）。ハブからリンク |
| 開発ツール入口 | 個別 URL・HTML の直リンク | `/dev` ハブ（`src/pages/dev/index.js`）に一元化 |

---

## 追加・変更時のチェックリスト

1. 新規画面は `src/pages/dev/` + development 限定 `getServerSideProps`。
2. 本番ビューアに載せるオーバーレイのみ `spotPins/` または既存ビューアツリーに置き、ON/OFF はクエリパラメータで契約化。
3. ファイル書き込みは `src/pages/api/dev/*` に集約し、クライアントから直接 FS を触らない。
4. ハブ（`/dev`）にカードと URL を 1 行で追記し、本 SPEC の表を同期する。