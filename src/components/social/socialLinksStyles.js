// ソーシャルリンク専用スタイル（Tailwind CSS + sl-* 安定マーカー）
// 子孫セレクタ(.sl-footer-style .sl-icon / .sl-icon-style a img)・768px @media は globals.css（@layer 外）で管理。
export const styles = {
  links: "sl-links hidden",
  link: "sl-link",
  icon: "sl-icon",
  footerStyle:
    "sl-footer-style [grid-row:3] justify-self-center self-start flex gap-x-[10px] justify-center text-white [font-family:var(--title-font)]",
  iconStyle: "sl-icon-style",
};

export default styles;
