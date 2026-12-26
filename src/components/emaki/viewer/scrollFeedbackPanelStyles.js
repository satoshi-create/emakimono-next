// 絵巻フィードバックパネル専用スタイル（Tailwind CSS + sfp-* 安定マーカー）
// @keyframes sfp-slide-up は globals.css（@layer 外）で管理。
export const styles = {
  overlay:
    "fixed inset-0 z-[450] flex items-end justify-center pb-[18vh]",
  backdrop: "fixed inset-0 bg-[rgba(0,0,0,0.35)] cursor-pointer -z-[1]",
  modal:
    "sfp-modal bg-[rgba(255,255,255,0.96)] rounded-none pt-[1.25rem] px-[1.25rem] pb-[1rem] max-w-[360px] w-[88%] relative shadow-[0_8px_32px_rgba(0,0,0,0.15)]",
  closeBtn:
    "absolute top-[0.625rem] right-[0.625rem] bg-transparent border-none text-[1.125rem] cursor-pointer text-[#666] py-[0.25rem] px-[0.5rem] leading-none rounded-none hover:opacity-50",
  title:
    "[font-family:var(--font-ui)] text-[0.9375rem] font-medium text-[var(--clr-text-muted)] m-0 mb-[0.75rem] text-center px-[1.5rem]",
  choices: "flex flex-col gap-[0.5rem]",
  choiceBtn:
    "[font-family:var(--font-ui)] text-[0.875rem] text-left py-[0.625rem] px-[0.875rem] border border-[rgba(0,0,0,0.08)] rounded-none bg-white text-[var(--clr-text)] cursor-pointer transition-[background,border-color] duration-150 ease-out hover:enabled:bg-[rgba(255,140,100,0.08)] hover:enabled:border-[rgba(255,140,100,0.35)] disabled:opacity-60 disabled:cursor-wait",
  thanks:
    "[font-family:var(--font-ui)] text-[0.9375rem] text-[var(--clr-text-muted)] text-center py-[1rem] px-[0.5rem]",
  error:
    "[font-family:var(--font-ui)] text-[0.8125rem] text-[#c53030] text-center mt-[0.5rem]",
};

export default styles;
