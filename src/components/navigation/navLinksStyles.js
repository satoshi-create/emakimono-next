// ナビゲーションリンク専用スタイル（Tailwind CSS + nl-* 安定マーカー）
// 768px 以上の @media・子孫セレクタ・疑似要素(::after)は globals.css（@layer 外）で管理。
export const styles = {
  links: "nl-links hidden",
  linksName: "nl-links-name",
  linksNameAlpha: "nl-links-name-alpha",
  linksNameAlphaOpen: "nl-links-name-alpha-open",
  active: "nl-active",
  menu: "nl-menu",
  submenu: "nl-submenu",
  submenuOpen: "nl-submenu-open",
};

export default styles;
