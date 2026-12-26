// ヘッダー専用スタイル（Tailwind CSS + hdr-* 安定マーカー）
// 768px / 1024px の @media 切替は globals.css（@layer 外）で管理。
export const styles = {
  header:
    "sticky top-0 z-[100] bg-[var(--clr-white)] shadow-[0_2px_10px_rgba(0,0,0,0.06)] gap-[10px]",
  "header-fixed":
    "shadow-[0_5px_15px_rgba(0,0,0,0.1)] left-0 fixed top-0 w-full z-[100] py-[1rem] px-0",
  center:
    "hdr-center grid [grid-auto-flow:column] [grid-auto-columns:20px_minmax(0,1fr)_auto_auto] items-center gap-[8px] w-full min-w-0",
  title:
    "hdr-title flex items-center gap-x-[0.8rem] [font-family:var(--font-story)] text-[var(--title-size-prt)] font-medium tracking-[0.02em] whitespace-nowrap [word-break:keep-all] min-w-0 overflow-hidden text-ellipsis",
  favicon:
    "hdr-favicon w-[20px] h-[20px] min-w-[20px] min-h-[20px] object-contain block shrink-0",
  openbtn: "hdr-openbtn shrink-0 inline-flex items-center [font-size:unset]",
  menuIcon: "w-[24px] h-[24px] [stroke-width:1.75]",
  contacticon: "w-[24px] h-[24px] shrink-0",
  contactbtn:
    "border-none bg-transparent p-0 cursor-pointer inline-flex items-center text-inherit",
  links: "hidden",
  sociallinks: "hdr-sociallinks hidden",
  nav: "block",
  desktopOnly: "hdr-desktop-only hidden",
  searchDesktop: "hdr-search-desktop hidden",
  mobileToolbar:
    "hdr-mobile-toolbar flex items-center gap-[2px] shrink-0",
};

export default styles;
