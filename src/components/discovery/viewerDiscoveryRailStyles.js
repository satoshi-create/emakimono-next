// ディスカバリーレール専用スタイル（Tailwind CSS + vdr-* 安定マーカー）
// .ltr 連動・メディアクエリ・hover メディアクエリは globals.css の .vdr-* 規則で管理。
export const styles = {
  rail:
    "vdr-rail relative flex flex-col gap-3 p-3 h-full min-h-0 box-border bg-[var(--clr-surface)] border border-[rgb(20_20_20/0.08)] rounded-none",
  head:
    "vdr-head flex flex-wrap items-baseline justify-between gap-x-3 gap-y-[0.35rem] min-h-[var(--discovery-rail-peek,2.75rem)] box-border pe-9",
  headActions: "vdr-head-actions flex flex-wrap items-center gap-2",
  railToggleBtn:
    "vdr-toggle-btn absolute top-2 end-2 z-[2] inline-flex items-center justify-center w-7 h-7 p-0 border-0 rounded-[var(--radius-control,6px)] bg-transparent text-[var(--clr-text-muted)] opacity-65 text-[0.8125rem] leading-none cursor-pointer transition-[color,border-color,background] duration-150 hover:opacity-100 hover:bg-[rgb(20_20_20/0.06)] hover:text-[var(--clr-text)] focus-visible:outline-2 focus-visible:outline-[var(--clr-accent)] focus-visible:outline-offset-1 focus-visible:text-[var(--clr-link)]",
  railExpandBtn: "",
  title:
    "font-[var(--font-ui)] text-[clamp(0.9375rem,1.1vw,1.125rem)] font-bold m-0 text-[var(--clr-text)]",
  hubCta:
    "vdr-hub-cta font-[var(--font-ui)] text-[0.8125rem] text-[var(--clr-link)] no-underline focus-visible:underline",
  lead:
    "font-[var(--font-story)] text-[0.75rem] text-[var(--clr-text-muted)] m-0 leading-[1.45]",
  empty: "text-[0.8125rem] text-[var(--clr-text-muted)] m-0",
  list:
    "vdr-list list-none m-0 p-0 flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto",
  metaRow: "flex items-center justify-between gap-2 mt-[0.1rem]",
  viewCount:
    "inline-flex items-center gap-[0.2rem] text-[0.6875rem] text-[var(--color-muted,#6b7280)] [font-feature-settings:'tnum']",
  viewIcon: "text-[0.75rem] opacity-75",
  sectionHeader:
    "list-none mt-3 mb-1 pt-[0.4rem] px-1 pb-[0.2rem] border-t border-dashed border-[var(--color-border,#e5e7eb)]",
  sectionTitle:
    "text-[0.75rem] font-bold text-[var(--color-muted,#6b7280)] tracking-[0.03em] block",
  card:
    "vdr-card flex gap-[0.625rem] items-center p-[0.4rem] rounded-none no-underline text-[var(--clr-text)] border border-transparent transition-[border-color,background] duration-150 focus-visible:border-[var(--clr-accent)] focus-visible:bg-[var(--clr-bg)]",
  thumbWrap:
    "vdr-thumb-wrap shrink-0 w-[clamp(96px,7.5vw,136px)] aspect-video h-auto rounded-none overflow-hidden bg-[#7c7c7cc9] leading-none",
  body: "flex flex-col gap-[0.35rem] min-w-0",
  itemTitle:
    "font-[var(--font-ui)] text-[clamp(0.8125rem,0.95vw,0.9375rem)] font-semibold leading-[1.35]",
  hint:
    "font-[var(--font-story)] text-[clamp(0.6875rem,0.8vw,0.8125rem)] text-[var(--clr-text-muted)]",
  rankingLink:
    "vdr-ranking-link font-[var(--font-ui)] text-[0.75rem] text-[var(--clr-text-muted)] no-underline self-end mt-1 focus-visible:text-[var(--clr-link)] focus-visible:underline",
  ltr: "vdr-ltr",
  primaryNudgeCard: "border border-[var(--clr-accent,#c2410c)] bg-transparent",
  nudgeBadge: "hidden",
  expandMoreBtn:
    "vdr-expand-more-btn self-end w-auto mt-1 m-0 p-0 border-0 rounded-none bg-transparent text-[var(--clr-text-muted)] font-[var(--font-ui)] text-[0.75rem] font-medium cursor-pointer no-underline focus-visible:text-[var(--clr-link)] focus-visible:underline",
};

export default styles;
