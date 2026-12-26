// 検索ボックスボタン専用スタイル（Tailwind CSS + sbb-* 安定マーカー）
// 子孫セレクタ(svg / span)・768px @media は globals.css（@layer 外）で管理。
export const styles = {
  searchboxbtn: "sbb-btn transition-[var(--transition)] hover:opacity-60",
  iconOnly:
    "sbb-icon-only border-none bg-transparent p-[0.25rem] inline-flex items-center justify-center cursor-pointer text-inherit",
};

export default styles;
