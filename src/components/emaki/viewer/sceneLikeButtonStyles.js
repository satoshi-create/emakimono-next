// シーンいいねボタン専用スタイル（Tailwind CSS + slb-* 安定マーカー）
// 子孫セレクタ・@media・@keyframes slb-thumb-pop は globals.css（@layer 外）で管理。
export const styles = {
  button:
    "flex items-center justify-center gap-[0.2rem] w-full min-w-0 py-[0.3rem] px-[0.5rem] text-[rgba(255,255,255,0.8)] transition-[var(--transition)] cursor-pointer bg-[rgba(0,0,0,0.7)] text-[0.75rem] hover:bg-[rgba(0,0,0,0.85)] hover:text-white",
  liked: "text-[var(--clr-accent-02)] bg-[rgba(0,0,0,0.85)]",
  barLikeGroup:
    "inline-flex items-center gap-[0.15rem] flex-none bg-transparent transition-[border-color] duration-200 ease-out",
  barFramed:
    "pt-[0.1rem] pr-[0.35rem] pb-[0.1rem] pl-[0.15rem] rounded-[2px] border border-[rgba(0,0,0,0.12)]",
  barLikedGroup: "slb-bar-liked-group border-[rgba(255,140,119,0.45)]",
  overlayLikeGroup:
    "slb-overlay-like-group inline-flex flex-row items-center justify-center gap-[0.12em] bg-transparent transition-[border-color] duration-200 ease-out",
  overlayFramed:
    "slb-overlay-framed pt-[0.12em] pr-[0.32em] pb-[0.12em] pl-[0.14em] rounded-[2px] border border-[rgba(255,255,255,0.35)]",
  overlayLikedGroup: "slb-overlay-liked-group border-[rgba(255,140,119,0.55)]",
  barButton:
    "slb-bar-button inline-flex items-center justify-center flex-none w-[28px] h-[28px] p-0 border-none bg-transparent text-[var(--clr-text-muted,#666)] cursor-pointer transition-[color,transform] duration-200 ease-out hover:text-[var(--clr-accent)] hover:scale-110",
  barLiked: "text-[var(--clr-accent)] hover:text-[var(--clr-accent)]",
  overlayButton:
    "inline-flex items-center justify-center w-[1.15em] h-[1.15em] p-0 border-none bg-transparent text-[rgba(255,255,255,0.95)] cursor-pointer text-[inherit] transition-[color,transform] duration-200 ease-out hover:text-[var(--clr-accent)] hover:scale-110",
  overlayLiked: "text-[var(--clr-accent)] hover:text-[var(--clr-accent)]",
  barCount:
    "slb-bar-count min-w-[1ch] text-[var(--clr-text-muted,#666)] text-[0.75rem] leading-none",
  overlayCount:
    "slb-overlay-count min-w-[1ch] text-[rgba(255,255,255,0.95)] text-[0.65em] leading-none tracking-normal [font-variant-numeric:tabular-nums]",
  icon: "w-[1em] h-[1em] transition-[var(--transition)]",
  animating: "slb-animating",
};

export default styles;
