// 絵巻読了フィードバックプロンプト専用スタイル（Tailwind CSS + sfep-* 安定マーカー）
// @keyframes sfep-fade-in は globals.css（@layer 外）で管理。
export const styles = {
  prompt:
    "sfep-prompt fixed bottom-[calc(12px+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-[400] max-w-[min(94vw,420px)] bg-[rgba(255,252,246,0.96)] backdrop-blur-[8px] rounded-none shadow-[0_4px_20px_rgba(0,0,0,0.18)] py-[0.625rem] px-[0.75rem] flex flex-wrap items-center gap-y-[0.5rem] gap-x-[0.625rem] transition-opacity duration-300 ease-linear",
  hidden: "opacity-0 pointer-events-none",
  text:
    "[flex:1_1_100%] [font-family:var(--font-ui)] text-[0.8125rem] text-[var(--clr-text)] leading-[1.4] m-0",
  actions: "flex flex-wrap items-center gap-[0.4rem] flex-1",
  openBtn:
    "shrink-0 [font-family:var(--font-ui)] text-[0.8125rem] font-medium py-[0.375rem] px-[0.75rem] border-none rounded-none bg-[var(--clr-accent)] text-white cursor-pointer whitespace-nowrap hover:opacity-90",
  closeBtn:
    "shrink-0 bg-transparent border-none text-[#888] text-[1.125rem] leading-none cursor-pointer py-[0.125rem] px-[0.25rem] ml-auto hover:text-[#555]",
};

export default styles;
