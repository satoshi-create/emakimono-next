// 絵巻ページヘッダー専用スタイル（Tailwind CSS + eph-* 安定マーカー）
// 768px / 1024px の @media 切替は globals.css（@layer 外）で管理。
export const styles = {
  center:
    "eph-center grid [grid-auto-flow:column] [grid-auto-columns:20px_minmax(0,1fr)_auto] items-center gap-[8px] w-full min-w-0",
  header: "eph-header bg-[var(--clr-white)] py-[0.5rem] px-0",
  sociallinks: "eph-sociallinks hidden",
  title:
    "eph-title [font-family:var(--font-story)] text-[var(--title-size-prt)] font-medium tracking-[0.02em] normal-case whitespace-nowrap justify-self-start transition-[var(--transition)] min-w-0 overflow-hidden text-ellipsis hover:opacity-60",
  favicon:
    "eph-favicon w-[20px] h-[20px] min-w-[20px] min-h-[20px] object-contain block shrink-0",
  contactbtn: "transition-[var(--transition)] shrink-0 hover:opacity-60",
  openbtn: "transition-[var(--transition)] shrink-0 hover:opacity-60",
  contacticon: "w-[24px] h-[24px]",
  fabarsicon: "w-[24px] h-[24px]",
  serchicon: "w-[24px] h-[24px]",
  nav: "block",
  desktopOnly: "eph-desktop-only hidden",
  langMobile: "eph-lang-mobile flex items-center gap-[4px] shrink-0",
};

export default styles;
