// 横画面絵巻レイアウト専用スタイル（Tailwind CSS + elc-* 安定マーカー）
// grid / sticky / theater 連動・メディアクエリは globals.css の .elc-* 規則で管理。
export const styles = {
  fullscreenShell: "w-full h-[var(--vh-100)] overflow-hidden",
  fullscreenViewer: "w-full h-full",
  wrapper: "elc-wrapper",
  ltr: "elc-ltr",
  theater: "elc-theater",
  viewerCell: "elc-viewer-cell",
  discoveryRail: "elc-discovery-rail",
  discoveryRailLtr: "elc-discovery-rail-ltr",
  discoveryRailSlide: "elc-discovery-rail-slide",
  discoveryRailSlideLtr: "elc-discovery-rail-slide-ltr",
  railOpenFloatingBtn:
    "fixed right-0 top-1/2 -translate-y-1/2 z-40 flex items-center gap-1 py-3 pr-2 pl-3 bg-[rgba(30,41,59,0.78)] text-white border-0 rounded-none text-[0.8125rem] cursor-pointer shadow-[-1px_2px_6px_rgba(0,0,0,0.1)] backdrop-blur-[4px] transition-[background,opacity,transform] duration-200 opacity-75 [writing-mode:vertical-rl] tracking-[0.1em] hover:opacity-100 hover:bg-[rgba(15,23,42,0.95)] hover:-translate-x-[2px]",
  borderline: "w-full h-px bg-[rgb(199,199,199)] my-2 mx-auto",
  metadata: "elc-metadata",
  metadataA: "flex flex-wrap items-center gap-x-4 gap-y-2",
  rankTag:
    "inline-flex items-center gap-[0.3rem] text-[0.85rem] font-medium text-[#b8860b] transition-[var(--transition)] hover:text-[#daa520]",
  compositionBadge:
    "inline-flex items-center gap-[0.3rem] py-[0.15rem] px-[0.65rem] rounded-[var(--radius-badge,4px)] border border-[#c59b27] bg-[rgb(197_155_39/0.12)] text-[#8a6405] font-[var(--font-ui)] text-[0.78rem] font-bold leading-[1.5] whitespace-nowrap no-underline transition-[var(--transition)] hover:bg-[#b8860b] hover:border-[#b8860b] hover:text-white",
  rankIcon: "text-[0.75rem] text-[#daa520]",
  rankDivider: "text-[var(--clr-grey-light)] font-extralight mx-[0.05rem]",
  rankViewIcon: "text-[0.6rem] text-[var(--clr-grey-light)]",
  totalLikesBadge:
    "elc-total-likes-badge inline-flex items-center gap-1 py-[0.1rem] px-2 rounded-[var(--radius-badge,4px)] bg-[rgb(255_140_119/0.12)] text-[var(--clr-accent,#ff8c77)] font-[var(--font-ui)] text-[0.8rem] font-bold leading-[1.5] whitespace-nowrap",
  genjieslugBox:
    "elc-genjieslug-box self-center transition-[var(--transition)] text-[14px] border border-double border-black flex flex-row gap-2 hover:bg-[var(--clr-black)] hover:border-white",
  genjieslugTitle: "elc-genjieslug-title p-[0.2rem] font-[var(--font-ui)] transition-[var(--transition)]",
  representativeLink:
    "self-start mt-2 py-[0.4rem] px-[0.9rem] border border-[var(--clr-accent-02)] rounded-[var(--radius-control,6px)] text-[var(--clr-accent-02)] font-[var(--font-ui)] text-[13px] whitespace-nowrap transition-[var(--transition)] hover:bg-[var(--clr-accent-02)] hover:text-[var(--clr-white)]",
  linkedbutton:
    "self-center bg-[var(--clr-accent-02)] border border-[var(--clr-accent-02)] rounded-[var(--radius-control,6px)] transition-[var(--transition)] font-[var(--font-ui)] py-2 px-4 text-[var(--clr-white)] text-base whitespace-nowrap text-center shrink-0 hover:bg-[var(--clr-white)] hover:text-[var(--clr-accent-02)]",
  actionGroup: "flex items-center gap-3 ml-auto shrink-0",
  tags: "flex flex-row gap-6 font-[var(--font-ui)]",
  portraitImage: "rounded-none border border-white/50 bg-[rgb(61,61,61)]",
  name: "elc-name transition-[var(--transition)] text-[clamp(0.75rem,0.7rem+0.25vw,0.875rem)] text-center",
  cat: "elc-cat flex justify-start gap-x-2 text-[clamp(0.75rem,0.7rem+0.25vw,0.875rem)] font-[var(--font-ui)] font-medium",
  title:
    "self-center font-semibold text-[1.15rem] text-[var(--clr-black)] font-[var(--font-ui)] capitalize break-words shrink min-w-0",
  titleRow: "flex items-center gap-2 flex-wrap min-w-0 w-full",
  titleLeading: "inline-flex items-center gap-2 flex-wrap min-w-0",
  authorLink: "cursor-pointer transition-[var(--transition)] min-w-0 hover:opacity-60",
  author: "font-semibold text-[0.95rem] text-[var(--clr-black)] font-[var(--font-ui)] capitalize",
  metadataB: "elc-metadata-b grid gap-y-[15px] font-[var(--font-ui)] bg-[rgb(245_245_245)] py-8 px-6 rounded-none",
  metaBtitle: "elc-meta-b-title",
  desc: "elc-desc text-[0.95rem] leading-[1.7] text-[var(--clr-black)]",
  authority: "elc-authority font-[var(--font-ui)] text-[0.7rem] font-thin text-[var(--clr-grey)]",
  refLabel: "elc-ref-label mt-2 mb-1 font-[var(--font-ui)] text-[0.75rem] font-semibold text-[var(--clr-text-muted)]",
  authoritySummary:
    "elc-authority-summary cursor-pointer font-medium text-[0.8rem] text-[var(--clr-text-muted)] list-none mb-1",
  sourceLink: "text-[var(--clr-grey)]",
  keywodtTitle:
    "text-[var(--text-size-prt)] text-[var(--clr-link)] font-semibold transition-[var(--transition)] hover:opacity-60",
  subgrid: "hidden",
  tagCloud: "border border-[rgb(209_209_209)] rounded-none p-4 mt-2",
  recommendEmaki: "hidden",
};

export default styles;
