// === AI 用 scroll_config 作成プロンプト（絵巻一発登録） ===
// テンプレート本文は scrolls/_template/scroll_config.yaml を API 経由で渡す（直書きしない）

export type BuildScrollUploadAiPromptParams = {
  scrollId: string;
  total: number;
  isRtl: boolean;
  templateYaml: string;
};

export function buildScrollUploadAiPrompt({
  scrollId,
  total,
  isRtl,
  templateYaml,
}: BuildScrollUploadAiPromptParams): string {
  const directionLabel = isRtl ? "RTL（右→左）" : "LTR（左→右）";
  const totalPadded = String(Math.max(0, total)).padStart(2, "0");
  const sid = (scrollId || "").trim() || "scroll";

  const lines: string[] = [
    "以下の絵巻の scroll_config.yaml を作成してください。",
    "",
    `- scroll_id: ${sid}`,
    `- 総枚数: ${total} 枚（連番は 01〜${totalPadded}）`,
    `- 進行方向: ${directionLabel}`,
    "",
    `添付の番号付きコンタクトシート（slice_index_sheet.jpg）の各番号（01, 02, ...）を見て、絵巻の場面転換に合わせて scenes[].range を [開始, 終了]（1始まり・開始≦終了）で正確に指定して YAML を作成してください。range は 1〜${total} を欠番・重複なくすべてカバーするようにしてください。`,
    "",
    "【解説文（desc / descen 等）の記述ルール】",
    "- 画像の区切りやコマ番号は鑑賞者には見えないため、解説文に「2コマ（07・08）」「07枚目」「尾部（07）〜頭部（08）」のような枚数・番号・画像分割に関する言及は絶対に含めないこと。",
    "- あくまで絵巻の内容・モチーフ・物語・情景そのものの解説に徹すること。",
  ];

  const trimmedTemplate = (templateYaml || "").trim();
  if (trimmedTemplate) {
    lines.push(
      "",
      "【出力テンプレート（最新の scroll_config.yaml 形式）】",
      trimmedTemplate
    );
  }

  return lines.join("\n");
}