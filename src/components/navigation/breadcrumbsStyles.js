// パンくずリスト専用スタイル（Tailwind CSS + bc-* 安定マーカー）
// 直下セレクタ(> *)・768px 以上の @media は globals.css（@layer 外）で管理。
export const styles = {
  container:
    "bc-container grid [grid-template-columns:1fr_min(calc(100vw-(5vw*2)),1200px)_1fr]",
  breadcrumbs: "bc-breadcrumbs flex gap-[0.5rem]",
};

export default styles;
