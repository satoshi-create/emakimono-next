// 最新公開絵巻カルーセル専用スタイル（Tailwind CSS + hls-* 安定マーカー）
// scrollbar / thumbWrap img / レスポンシブ幅 / prefers-reduced-motion は globals.css の .hls-* 規則で管理。
export const styles = {
  section: "bg-[var(--clr-bg)]",
  carouselWrap: "flex items-center gap-[0.35rem] w-full max-w-full mx-auto",
  navBtn:
    "shrink-0 inline-flex items-center justify-center w-6 h-6 p-0 border-0 rounded-none bg-transparent text-[var(--clr-text-muted)] text-[1.1rem] leading-none cursor-pointer transition-colors duration-200 font-[var(--font-ui)] hover:text-[var(--clr-link)] focus-visible:text-[var(--clr-link)]",
  scroller:
    "hls-scroller flex-1 min-w-0 overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth [-webkit-overflow-scrolling:touch] [scrollbar-width:thin]",
  track:
    "flex flex-row items-stretch gap-3 w-full min-w-max [direction:ltr]",
  card:
    "hls-card flex flex-col gap-2 min-h-0 flex-[0_0_min(72vw,240px)] snap-start p-[0.6rem] border border-[rgb(20_20_20/0.08)] rounded-none bg-[var(--clr-surface)] no-underline text-[var(--clr-text)] transition-[border-color,box-shadow] duration-200 hover:border-[var(--clr-accent)] hover:shadow-[0_4px_16px_rgb(255_140_119/0.12)] focus-visible:border-[var(--clr-accent)] focus-visible:shadow-[0_4px_16px_rgb(255_140_119/0.12)]",
  thumbWrap:
    "hls-thumb-wrap relative shrink-0 w-full h-[64px] rounded-none overflow-hidden bg-[#7c7c7cc9]",
  body: "flex flex-col gap-[0.3rem] min-w-0 flex-1",
  metaRow: "flex flex-wrap items-center gap-[0.35rem]",
  orderBadge:
    "font-[var(--font-ui)] text-[0.6875rem] font-bold text-[var(--clr-accent)] bg-[rgb(255_140_119/0.12)] py-[0.1rem] px-[0.4rem] rounded-[var(--radius-badge,4px)]",
  newBadge:
    "font-[var(--font-ui)] text-[0.625rem] font-bold tracking-[0.04em] text-[var(--clr-bg)] bg-[var(--clr-accent)] py-[0.1rem] px-[0.35rem] rounded-[var(--radius-badge,4px)]",
  date: "font-[var(--font-ui)] text-[0.75rem] text-[var(--clr-text-muted)]",
  title:
    "font-[var(--font-ui)] text-[0.875rem] font-semibold leading-[1.35] [overflow-wrap:anywhere]",
  typeRow: "inline-flex items-center gap-[6px] flex-wrap",
  era: "font-[var(--font-ui)] text-[0.6875rem] text-[var(--clr-text-muted)]",
  typeBadgeEmaki:
    "text-[0.65rem] leading-[1.2] py-[2px] px-2 rounded-[var(--radius-badge,4px)] font-semibold text-[#5c5348] bg-[#f5f0e6] border border-[rgba(92,83,72,0.25)]",
  typeBadgeByobu:
    "text-[0.65rem] leading-[1.2] py-[2px] px-2 rounded-[var(--radius-badge,4px)] font-semibold text-[#c9a227] bg-[rgba(15,23,42,0.92)] border border-[rgba(201,162,39,0.45)]",
};

export default styles;
