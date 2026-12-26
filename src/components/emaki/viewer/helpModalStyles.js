// 内部ヘルプモーダル専用スタイル（Tailwind CSS + hm-* 安定マーカー）
// @keyframes hm-slide-up・@media（767px以下 / 600-800px / landscape）連動は globals.css（@layer 外）で管理。
export const styles = {
  overlay:
    "hm-overlay fixed inset-0 z-[450] flex items-end justify-center pb-[18vh] transition-opacity duration-300 ease-out",
  backdrop: "fixed inset-0 bg-[rgba(0,0,0,0.35)] cursor-pointer -z-[1]",
  modal:
    "hm-modal bg-[rgba(255,255,255,0.96)] rounded-none pt-[1.25rem] px-[1.75rem] pb-[1.5rem] max-w-[360px] w-[88%] relative shadow-[0_8px_32px_rgba(0,0,0,0.15)]",
  closeBtn:
    "absolute top-[0.625rem] right-[0.625rem] bg-transparent border-none text-[1.125rem] cursor-pointer text-[#666] py-[0.25rem] px-[0.5rem] leading-none transition-opacity duration-200 rounded-none hover:opacity-50 focus:outline-2 focus:outline-[var(--clr-accent)] focus:outline-offset-2",
  title:
    "hm-title [font-family:var(--font-ui)] text-[0.9375rem] font-medium text-[var(--clr-text-muted)] m-0 mb-[1rem] text-center",
  content: "hm-content flex flex-col gap-[0.875rem] max-h-[50vh] overflow-y-auto",
  helpItem: "hm-help-item flex items-center gap-[0.875rem]",
  iconWrapper:
    "hm-icon-wrapper shrink-0 w-[40px] h-[40px] text-[var(--clr-accent)] flex items-center justify-center",
  label:
    "hm-label [font-family:var(--font-ui)] text-[0.8125rem] text-[var(--clr-text-muted)] m-0 leading-[1.4]",
  guideLink:
    "block mt-[1rem] pt-[0.875rem] border-t border-[rgba(0,0,0,0.08)] [font-family:var(--font-ui)] text-[0.8125rem] text-[var(--clr-link)] text-center no-underline transition-opacity duration-200 hover:opacity-70",
};

export default styles;
