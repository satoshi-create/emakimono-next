/**
 * =============================================================================
 * 1. 絵巻キーワード・登場人物タグ型定義 (EmakiTagItem)
 * =============================================================================
 */
export interface EmakiTagItem {
  name: string;
  id: string;
  slug: string;
}

/** スポット矩形（スライス内 % 幅・高さ） */
export interface EmakiSpotRect {
  w: number;
  h: number;
}

/** スポットバッジ位置（スライス内 %） */
export interface EmakiSpotBadgePos {
  x: number;
  y: number;
}

/** パノラマ strip 写像用（実行時に付与される場合あり） */
export interface EmakiSpotStripBounds {
  leftPct: number;
  spanPct: number;
}

/**
 * スポットピン1件（`emakis[].spots` または巻全体 `spots`）。
 * update-spot API・spotPins 編集ストアと整合。
 */
export interface EmakiSpot {
  id: string;
  name?: string;
  nameen?: string;
  name_zh?: string;
  name_fr?: string;
  name_es?: string;
  name_ko?: string;
  kind?: string;
  x: number;
  y: number;
  rect?: EmakiSpotRect;
  badgePos?: EmakiSpotBadgePos;
  description?: string;
  descriptionen?: string;
  description_zh?: string;
  description_fr?: string;
  description_es?: string;
  description_ko?: string;
  isPanorama?: boolean;
  quizQuestionId?: string;
  scale?: number;
  hidden?: boolean;
  stripBounds?: EmakiSpotStripBounds;
  /** 編集 UI / パノラマ計算で参照されるスライス索引 */
  sliceIndex?: number;
  [key: string]: unknown;
}

/**
 * =============================================================================
 * 2. 絵巻シーン（場面・詞書）要素型定義 (EmakiSceneItem)
 * -----------------------------------------------------------------------------
 * SPEC.md 4.3 スキーマ不変契約に基づき、sync_all.py が出力する全フィールドを保持。
 * =============================================================================
 */
export interface EmakiSceneItem {
  /** 種別（"ekotoba" | "image" など） */
  cat: string;
  /** シーンID（章番号文字列） */
  chapter: string;
  /** 画像配信元設定（"cloudflare" | "r2"） */
  config: string;
  /** 画像パスまたはURL */
  src: string;
  /** 画像識別名 */
  name?: string;
  /** 元画像高さ（文字列または数値） */
  srcHeight: string | number;
  /** 元画像幅（文字列または数値） */
  srcWidth: string | number;
  /** 現代語訳・解説テキスト */
  gendaibun?: string;
  /** 詞書原文テキスト */
  kotobagaki?: string;
  /** 英語解説テキスト */
  descEn?: string;
  /** 関連モチーフID配列 */
  motifs?: string[];
  /** 画像スライス上のスポットピン */
  spots?: EmakiSpot[];
  /** 拡張フィールド許容 */
  [key: string]: unknown;
}

/**
 * =============================================================================
 * 2.9 元の構造・配置位置（目次「構造」タブ用の任意フィールド）
 * -----------------------------------------------------------------------------
 * 既存作品は未定義のまま無影響。regions の座標は図解領域内の %（0〜100）。
 * =============================================================================
 */
export interface EmakiOriginalStructureRegion {
  id: string;
  label: string;
  labelEn?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  target?: {
    emakiIndex?: number;
    chapter?: string;
    linkId?: number | string;
  };
}

export interface EmakiOriginalStructure {
  type: string;
  title: string;
  titleEn?: string;
  caption?: string;
  captionEn?: string;
  image?: string;
  aspect?: number | string;
  regions?: EmakiOriginalStructureRegion[];
}

/**
 * =============================================================================
 * 3. 絵巻メタデータ1巻分型定義 (EmakiMetadata)
 * -----------------------------------------------------------------------------
 * scroll-metadata/scrolls/{titleen}.json のスキーマ契約。
 * =============================================================================
 */
export interface EmakiMetadata {
  id: number;
  title: string;
  titleen: string;
  author: string;
  authoren: string;
  edition?: string;
  encodeUrl?: string;
  backgroundImage?: string;
  thumb: string;
  thumb2?: string;
  video?: string;
  era: string;
  eraen: string;
  desc: string;
  descen: string;
  readMore?: boolean;
  type: string;
  typeen: string;
  /** 制作国・文化圏（日本語表示名 / 英語スラッグ） */
  country?: string;
  countryen?: string;
  country_zh?: string;
  country_fr?: string;
  keyword?: EmakiTagItem[];
  personname?: EmakiTagItem[];
  kotobagaki?: boolean;
  favorite?: boolean;
  sourceImageUrl?: string;
  sourceImage?: string;
  metadesc?: string;
  gif?: string;
  sourceEkotoba?: string;
  emakis: EmakiSceneItem[];
  /** パノラマ／panels パイプライン用の巻全体スポット */
  spots?: EmakiSpot[];
  /** 目次「構造」タブ用の元の構造・配置位置図解（任意） */
  originalStructure?: EmakiOriginalStructure;
  title_zh?: string;
  author_zh?: string;
  era_zh?: string;
  type_zh?: string;
  desc_zh?: string;
  title_fr?: string;
  author_fr?: string;
  era_fr?: string;
  type_fr?: string;
  desc_fr?: string;
  /** 拡張フィールド許容 */
  [key: string]: unknown;
}

/**
 * =============================================================================
 * 4. 詞書・章テキスト1要素型定義 (EmakiChapterTextItem)
 * -----------------------------------------------------------------------------
 * scroll-texts/{titleen}.json の各要素スキーマ。
 * =============================================================================
 */
export interface EmakiChapterTextItem {
  chapter: string;
  genji_chapter?: string;
  title?: string;
  titleEn?: string;
  kotobagaki?: string;
  gendaibun?: string;
  descEn?: string;
  motifs?: string[];
  promptsEn?: Record<string, string>;
  [key: string]: unknown;
}

/**
 * =============================================================================
 * 5. 既存モジュール互換エイリアス (ScrollMetadata / EmakiTextData)
 * =============================================================================
 */
export type ScrollMetadata = EmakiMetadata;
export type EmakiTextData = EmakiChapterTextItem[];