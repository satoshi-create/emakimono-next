// 共有ボタン・共有メニュー専用スタイル（Tailwind CSS + sb-* 安定マーカー）
// 子孫セレクタ・@media (pointer: coarse) は globals.css（@layer 外）で管理。
export const styles = {
  row: "flex flex-row items-center gap-0",
  iconBtn:
    "sb-icon-btn inline-flex items-center justify-center w-[28px] h-[28px] p-0 border-none bg-transparent text-[var(--clr-text-muted,#666)] cursor-pointer transition-[var(--transition)] leading-none rounded-none hover:text-[var(--clr-accent-02,#ff8c77)] hover:scale-[1.08]",
  iconCopied: "text-[var(--clr-accent-green,#54896a)]",
  iconBtnLight:
    "sb-icon-btn-light text-[rgba(255,255,255,0.85)] hover:text-[var(--clr-accent,#ff8c77)]",
  brandIcon: "sb-brand-icon w-[1.1em] h-[1.1em] fill-current",
  lineLabel:
    "sb-line-label text-[0.55rem] font-bold tracking-[-0.02em] [font-family:var(--font-ui,'Noto_Sans_JP',sans-serif)]",
  menuWrap: "inline-flex",
  menuPopover:
    "fixed [transform:translate(-50%,calc(-100%-8px))] flex flex-col gap-[2px] w-max min-w-[180px] p-[6px] bg-[rgba(255,252,246,0.97)] backdrop-blur-[10px] [-webkit-backdrop-filter:blur(10px)] border border-[rgba(0,0,0,0.08)] rounded-none shadow-[0_8px_28px_rgba(0,0,0,0.2)] z-[60]",
  menuItem:
    "sb-menu-item inline-flex items-center gap-[8px] w-full py-[8px] px-[12px] border-none rounded-none bg-transparent text-[#444] text-[0.85rem] [font-family:var(--font-ui,'Noto_Sans_JP',sans-serif)] cursor-pointer transition-[background,color] duration-200 ease-out text-left hover:bg-[rgba(255,140,119,0.12)] hover:text-[var(--clr-accent)]",
};

export default styles;
