// 検索フォーム専用スタイル（Tailwind CSS + sf-* 安定マーカー）
// .sf-container > * は globals.css（@layer 外）で管理。
export const styles = {
  container:
    "sf-container grid [grid-template-columns:1fr_min(calc(100vw-(5vw*2)),1200px)_1fr]",
  input: "justify-self-start",
};

export default styles;
