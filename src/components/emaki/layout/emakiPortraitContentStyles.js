// 縦画面絵巻レイアウト専用スタイル（Tailwind CSS + epc-* 安定マーカー）
// 子孫セレクタ（.epc-cat > * 等）・::before・details[open]・@media は globals.css の .epc-* 規則で管理。
export const styles = {
  portraitViewportShell:
    "flex-1 min-h-0 flex flex-col overflow-hidden transition-opacity duration-[220ms] ease",
  wrapper: "epc-wrapper gap-y-6 my-8 mx-0",
  container: "flex flex-col gap-4",
  discoveryBelow: "mt-2",
  metadataA: "epc-metadata-a grid grid-cols-[auto_1fr] gap-[0.1rem]",
  titleRow:
    "epc-title-row flex items-center gap-2 [grid-row:1] [grid-column:1] flex-wrap min-w-0",
  titleLeading: "inline-flex items-center gap-[0.4rem] flex-wrap min-w-0",
  rankTag:
    "epc-rank-tag inline-flex items-center gap-[0.3rem] text-[0.8rem] font-medium text-[#b8860b] transition-[var(--transition)] whitespace-nowrap hover:text-[#daa520]",
  compositionBadge:
    "epc-composition-badge inline-flex items-center gap-1 py-[0.12rem] px-[0.55rem] rounded-[2px] border border-[#c59b27] bg-[rgb(197_155_39/0.12)] text-[#8a6405] font-[var(--font-ui)] text-[0.72rem] font-bold leading-[1.5] whitespace-nowrap no-underline transition-[var(--transition)] hover:bg-[#b8860b] hover:border-[#b8860b] hover:text-white",
  rankIcon: "text-[0.7rem] text-[#daa520]",
  rankDivider: "text-[var(--clr-grey-light)] font-extralight mx-[0.05rem]",
  rankViewIcon: "text-[0.55rem] text-[var(--clr-grey-light)]",
  totalLikesBadge:
    "epc-total-likes-badge inline-flex items-center gap-1 py-[0.1rem] px-[0.45rem] rounded-[2px] bg-[rgb(255_140_119/0.12)] text-[var(--clr-accent,#ff8c77)] font-[var(--font-ui)] text-[0.75rem] font-bold leading-[1.5] whitespace-nowrap",
  tags: "flex flex-row gap-x-6 gap-y-2 font-[var(--font-ui)] flex-wrap",
  portraitImage: "rounded-none border border-white/50 bg-[rgb(61,61,61)]",
  name: "epc-name transition-[var(--transition)] text-[clamp(0.75rem,0.7rem+0.25vw,0.875rem)] text-center",
  keywodtTitle: "text-[var(--text-size-prt)] text-[var(--clr-link)] font-semibold",
  cat: "epc-cat flex justify-start gap-x-2 text-[clamp(0.7rem,0.65rem+0.3vw,0.8125rem)] font-[var(--font-ui)] font-medium",
  title:
    "self-center font-semibold text-[var(--title-size-prt)] text-[var(--clr-black)] font-[var(--font-ui)] normal-case",
  authorLink:
    "cursor-pointer transition-[var(--transition)] min-w-0 [grid-row:2] [grid-column:1] hover:opacity-60",
  author:
    "font-normal text-[var(--text-size-prt)] text-[var(--clr-black)] font-[var(--font-ui)] normal-case",
  linkedbutton:
    "epc-linkedbutton bg-[var(--clr-accent-02)] border border-[var(--clr-accent-02)] rounded-[2px] transition-[var(--transition)] font-[var(--font-ui)] p-2 text-[var(--clr-white)] shrink-0 hover:bg-[var(--clr-white)] hover:text-[var(--clr-accent-02)]",
  actionGroup:
    "epc-action-group [grid-row:1] [grid-column:2] flex items-center justify-end gap-2 self-center justify-self-end",
  metadataB:
    "epc-metadata-b grid gap-y-[10px] font-[var(--font-ui)] bg-[rgb(245_245_245)] p-4 rounded-none",
  metaBtitle: "epc-meta-b-title",
  genjieslugBox:
    "epc-genjieslug-box [grid-row:1/span_2] self-start justify-self-start transition-[var(--transition)] text-[14px] border border-double border-black hover:bg-[var(--clr-black)] hover:border-white",
  genjieslugTitle:
    "epc-genjieslug-title p-[0.2rem] font-[var(--font-ui)] transition-[var(--transition)]",
  desc: "text-[var(--text-size-prt)] text-[var(--clr-black)]",
  authority:
    "epc-authority font-[var(--font-ui)] text-[0.7rem] font-thin text-[var(--clr-grey)]",
  refLabel:
    "epc-ref-label mt-2 mb-1 font-[var(--font-ui)] text-[0.75rem] font-semibold text-[var(--clr-text-muted)]",
  authoritySummary:
    "epc-authority-summary cursor-pointer font-medium text-[0.8rem] text-[var(--clr-text-muted)] list-none mb-1",
  sourceLink: "text-[var(--clr-grey)]",
  tagCloud: "rounded-none p-4 bg-[rgb(255_255_255/92%)]",
  borderline: "w-full h-px bg-[rgb(209_209_209)] my-2 mx-auto",
};

export default styles;
