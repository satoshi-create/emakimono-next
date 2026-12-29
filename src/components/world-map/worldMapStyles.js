// 世界巻物マップ専用スタイル（Tailwind CSS）
export const styles = {
  lead: "m-0 mb-[1.25rem] text-[var(--clr-text-muted)] [font-family:var(--font-story)] text-[0.95rem] leading-[1.65] max-w-[42rem]",
  filters: "flex flex-wrap gap-[0.5rem] mb-[1rem] items-center",
  filterBtn:
    "[font-family:var(--font-ui)] text-[0.8rem] py-[0.35rem] px-[0.75rem] border border-[var(--border,rgb(211_211_211/0.8))] bg-[var(--clr-surface,#f9fbff)] text-[var(--clr-text)] cursor-pointer transition-[background,border-color] duration-150 ease-out hover:border-[var(--clr-accent)]",
  filterBtnActive: "!bg-[var(--clr-accent)] !border-[var(--clr-accent)] !text-white",
  mapCtaBtn:
    "ml-auto [font-family:var(--font-ui)] text-[0.85rem] font-semibold py-[0.45rem] px-[0.9rem] bg-[var(--clr-accent)] border border-[var(--clr-accent)] text-white no-underline transition-[filter] duration-150 ease-out hover:brightness-[1.06]",
  featuredToggle:
    "ml-auto flex items-center gap-[0.4rem] text-[0.8rem] [font-family:var(--font-ui)] text-[var(--clr-text-muted)] cursor-pointer",
  mapWrap:
    "relative w-screen max-w-[100vw] left-1/2 -translate-x-1/2 z-0 h-[min(62vh,520px)] min-h-[360px] border-y border-[rgb(211_211_211/0.6)] border-x-0 rounded-none overflow-hidden",
  mapWrapPreview: "h-[clamp(320px,45vh,460px)] min-h-[320px]",
  mapPreviewShell: "relative w-full",
  mapPreviewLink:
    "absolute top-[0.75rem] right-[0.75rem] z-[500] [font-family:var(--font-ui)] text-[0.8rem] font-semibold py-[0.45rem] px-[0.75rem] bg-[rgba(255,255,255,0.94)] border border-[rgb(211_211_211/0.8)] text-[var(--clr-link)] no-underline shadow-[0_2px_8px_rgb(15_23_42/0.08)] transition-[background,border-color] duration-150 ease-out hover:border-[var(--clr-accent)] hover:bg-white",
  mapLoading:
    "grid place-items-center h-full min-h-[360px] text-[var(--clr-text-muted)] [font-family:var(--font-ui)] text-[0.9rem]",
  map: "h-full w-full",
  // Leaflet divIcon の HTML 文字列内で使うクラスは globals.css の wm-* を参照
  mapPinWrap: "wm-pin-wrap",
  mapPin: "wm-pin",
  mapPinFeatured: "wm-pin-featured",
  mapPinThumb: "wm-pin-thumb",
  mapPinThumbFeatured: "wm-pin-thumb-featured",
  pinTooltipTitle: "block font-semibold text-[0.78rem] leading-[1.3]",
  pinTooltipMeta: "block text-[0.7rem] opacity-90 mt-[0.15rem]",
  pinTooltip:
    "[font-family:var(--font-ui)] py-[0.35rem] px-[0.5rem] rounded-[var(--radius-badge,4px)]",
  popupCard: "[font-family:var(--font-ui)] min-w-[200px]",
  popupImg:
    "w-full h-[120px] object-cover rounded-none mb-[0.5rem] bg-[var(--clr-surface)]",
  popupTitle: "font-bold text-[0.9rem] m-0 mb-[0.25rem] leading-[1.35]",
  popupMeta:
    "text-[0.75rem] text-[var(--clr-text-muted)] m-0 mb-[0.5rem]",
  popupBtn:
    "inline-block text-[0.8rem] font-semibold text-[var(--clr-link)] no-underline hover:underline",
  list: "mt-[1.5rem] grid grid-cols-1 md:grid-cols-2 gap-[0.75rem]",
  listItem:
    "flex gap-[0.75rem] p-[0.65rem] border border-[rgb(211_211_211/0.5)] bg-[var(--clr-card,#fff)] no-underline text-inherit transition-shadow duration-150 ease-out hover:shadow-[0_2px_12px_rgb(0_0_0/0.06)]",
  listThumb: "w-[72px] h-[54px] shrink-0 object-cover bg-[var(--clr-surface)]",
  listBody: "min-w-0",
  listTitle: "text-[0.85rem] font-bold m-0 leading-[1.35]",
  listCountry: "text-[0.72rem] text-[var(--clr-text-muted)] m-0 mt-[0.15rem]",
};

export default styles;
