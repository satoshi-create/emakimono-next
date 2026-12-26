// 言語スイッチャー専用スタイル（Tailwind CSS + ls-* 安定マーカー）
// [aria-expanded="true"] 連動は globals.css（@layer 外）で管理。
export const styles = {
  switcher:
    "relative inline-flex items-center text-inherit [font-family:var(--font-ui)] text-[0.8125rem] font-medium tracking-[0.03em] shrink-0",
  trigger:
    "ls-trigger inline-flex items-center gap-[0.3rem] py-[0.3rem] px-[0.5rem] border border-[rgba(0,0,0,0.14)] rounded-[var(--radius-control,6px)] bg-transparent text-inherit [font:inherit] leading-none cursor-pointer transition-[var(--transition)] hover:bg-[rgba(0,0,0,0.04)] hover:border-[rgba(0,0,0,0.28)]",
  globeIcon: "opacity-[0.72] shrink-0",
  currentShort: "font-semibold",
  chevron: "text-[0.7rem] opacity-[0.65] transition-transform duration-150 ease-out",
  chevronOpen: "rotate-180",
  menu:
    "absolute top-[calc(100%+6px)] right-0 z-[1200] min-w-[156px] m-0 p-[0.3rem] list-none bg-white text-[#1f2328] border border-[rgba(0,0,0,0.12)] rounded-none shadow-[0_8px_24px_rgba(0,0,0,0.12)]",
  option:
    "w-full flex items-center justify-between gap-[0.65rem] py-[0.45rem] px-[0.6rem] border-none rounded-none bg-transparent text-inherit [font-family:var(--font-ui)] text-[0.8125rem] text-left cursor-pointer transition-[background] duration-[120ms] ease-out hover:bg-[rgba(0,0,0,0.05)]",
  optionActive: "font-semibold bg-[rgba(0,0,0,0.04)]",
  optionMain: "inline-flex items-center gap-[0.45rem]",
  optionShort: "inline-block min-w-[2.1em] text-[0.72rem] font-weight-600 font-semibold opacity-60",
  optionLabel: "whitespace-nowrap",
  check: "text-[0.75rem] opacity-[0.85]",
};

export default styles;
