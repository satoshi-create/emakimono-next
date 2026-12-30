// 縦画面インライン解説バー専用スタイル（Tailwind CSS + pcb-* 安定マーカー）
// sceneCommentaryBarStyles.js の共有クラスと併用（dual className）する。
export const portraitStyles = {
  wrap: "flex-1 h-full max-h-full min-h-0 overflow-hidden flex flex-col",
  portraitInlineBar:
    "pcb-inline-bar relative z-[26] flex-1 h-full max-h-full min-h-0 overflow-hidden flex flex-col justify-start bg-[var(--bar-bg,#fffcf6)] backdrop-blur-none shadow-none",
  header:
    "flex-1 basis-0 h-full max-h-full min-h-0 flex flex-col justify-start overflow-hidden cursor-default pt-1.5 px-[clamp(16px,3.6vw,32px)] pb-1",
  titleLine:
    "pcb-title-line flex w-full min-w-0 shrink-0 items-center justify-start gap-2 px-0 pb-0.5",
  sceneActionsRow:
    "pcb-scene-actions flex w-full min-w-0 shrink-0 items-center justify-end gap-2.5 pt-0.5 pb-0.5 px-3 text-slate-500 [&_button]:border-0 [&_button]:bg-transparent [&_button]:p-0 [&_button]:shadow-none [&_button]:text-slate-500 [&_button]:transition-colors [&_button]:hover:text-slate-800 [&_.slb-bar-button]:h-auto [&_.slb-bar-button]:w-auto [&_.slb-bar-button]:min-h-0 [&_.slb-bar-button]:min-w-0 [&_.slb-bar-button]:hover:scale-100 [&_svg]:h-[14px] [&_svg]:w-[14px] [&_svg]:text-[14px]",
  titleBtn: "pcb-title-btn min-w-0 flex-1 cursor-default overflow-hidden",
  title:
    "pcb-title block min-w-0 max-w-full truncate text-[var(--pcb-title-size)] leading-[1.35]",
  bodyRow:
    "pcb-body-row flex items-stretch shrink-0 min-h-0 overflow-hidden w-full gap-[2px] px-[clamp(4px,1.2vw,10px)]",
  body:
    "pcb-body flex-1 min-w-0 min-h-0 max-h-full overflow-x-hidden overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] pt-1 px-[clamp(16px,3.6vw,32px)] pb-[10px]",
  inlineDiscoverySlot: "hidden flex-[0_0_0] min-h-0 h-0 overflow-hidden w-full",
  utilityActions:
    "flex-none shrink-0 min-h-[42px] mt-auto flex items-center pt-[6px] px-3 pb-[max(10px,env(safe-area-inset-bottom,0px))] bg-white border-t border-black/[0.08] shadow-none",
  byobuActionsRow:
    "flex-none w-full min-w-0 px-[clamp(10px,2.4vw,16px)] pb-[6px] box-border overflow-hidden",
  portraitMetaFooter:
    "flex-1 min-w-0 flex flex-col justify-center pr-[2px] overflow-hidden",
  portraitMetaFooterBtn:
    "border-0 bg-transparent p-0 text-left font-inherit text-inherit cursor-pointer",
  portraitMetaTitleRow: "flex flex-col items-stretch gap-[2px] min-w-0 w-full",
  portraitMetaTitle:
    "pcb-portrait-meta-title block w-full font-bold text-[clamp(0.7rem,3.3vw,0.84rem)] leading-[1.25] text-[var(--clr-black,#141414)] whitespace-nowrap overflow-hidden text-ellipsis",
  portraitMetaSubRow:
    "flex items-center flex-nowrap gap-[5px] min-w-0 w-full overflow-hidden",
  portraitMetaRank:
    "inline-flex items-center gap-[3px] text-[0.72rem] font-semibold text-[#b8860b] whitespace-nowrap shrink-0 no-underline",
  portraitMetaAuthor:
    "flex-[0_1_auto] min-w-0 text-[0.72rem] leading-[1.25] text-[var(--clr-text-muted,#64748b)] whitespace-nowrap overflow-hidden text-ellipsis no-underline",
  portraitMetaDivider: "opacity-50 mx-[1px]",
  portraitMetaRow: "flex items-center justify-between gap-[6px] w-full min-w-0",
  utilityActionsEnd: "flex-none flex items-center gap-[2px]",
  metaListBtn: "w-[26px] h-[26px] text-[0.85rem]",
  portraitMetaBottomRow: "flex items-center justify-between w-full min-w-0",
  sectionPageIndicator:
    "flex-none self-center ml-[2px] py-[1px] px-[6px] rounded-[var(--radius-badge,4px)] text-[0.68rem] font-semibold tracking-[0.02em] text-[#64748b] bg-[rgba(148,163,184,0.18)] whitespace-nowrap leading-[1.3]",
  scrollSegmentBar:
    "flex flex-row-reverse items-stretch gap-[2px] w-full h-[5px] p-0 bg-[rgba(15,23,42,0.08)] shrink-0",
  ltr: "!flex-row",
  scrollSegment:
    "flex-1 basis-0 min-w-0 h-full p-0 border-0 bg-transparent cursor-pointer transition-colors duration-200",
  scrollSegmentPassed: "!bg-[rgba(194,65,12,0.35)]",
  scrollSegmentCurrent: "!bg-[var(--clr-accent,#c2410c)]",
  sectionStepper:
    "inline-flex items-center gap-[2px] h-[26px] px-1 rounded-[var(--radius-control,6px)] border-0 bg-[rgba(255,255,255,0.72)] shadow-none shrink-0",
  sectionStepBtn:
    "inline-flex items-center justify-center w-[22px] h-[22px] p-0 border-0 rounded-[var(--radius-control,6px)] bg-transparent text-[var(--clr-accent,#c2410c)] text-[0.95rem] font-bold leading-none cursor-pointer active:not-disabled:bg-[rgba(194,65,12,0.12)] disabled:text-[rgba(100,116,139,0.35)] disabled:cursor-default",
  sectionStepLabel:
    "text-[0.74rem] font-bold text-[#334155] px-[3px] tabular-nums select-text",
  bodyNavBtn:
    "flex-[0_0_30px] w-[30px] min-w-[28px] max-w-[34px] self-center shrink-0 inline-flex items-center justify-center p-0 border-0 rounded-[var(--radius-control,6px)] bg-transparent text-[var(--clr-accent,#c2410c)] text-[1.35rem] font-bold leading-none cursor-pointer transition-[background,opacity] duration-150 active:not-disabled:bg-[rgba(194,65,12,0.1)] disabled:text-[rgba(100,116,139,0.28)] disabled:cursor-default",
  inlineDiscoveryInner:
    "h-auto max-h-full overflow-hidden flex flex-col justify-center gap-1 pt-1 px-[clamp(12px,3vw,28px)] pb-[6px] box-border",
  inlineDiscoveryLabel:
    "m-0 shrink-0 font-[var(--font-ui)] text-[0.72rem] font-bold text-[var(--clr-text-muted,#64748b)] tracking-[0.02em]",
  inlineDiscoveryList:
    "list-none m-0 p-0 flex flex-col gap-[6px] min-h-0 overflow-hidden",
  inlineDiscoveryCard:
    "flex items-center gap-2 min-h-0 max-h-[56px] py-1 px-[6px] rounded-none border border-[rgba(15,23,42,0.06)] bg-[rgba(255,255,255,0.72)] no-underline text-inherit",
  inlineDiscoveryThumb:
    "flex-none w-[56px] h-[36px] rounded-none object-cover bg-[#e2e8f0]",
  inlineDiscoveryThumbPh:
    "flex-none w-[56px] h-[36px] rounded-none object-cover bg-[#e2e8f0]",
  inlineDiscoveryTitle:
    "flex-1 min-w-0 font-[var(--font-ui)] text-[0.78rem] font-semibold leading-[1.3] text-[var(--clr-text,#141414)] [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden",
  bodyText:
    "pcb-body-text max-w-[64ch] text-[var(--pcb-body-size)] leading-[1.65]",
  gendaibun:
    "pcb-gendaibun max-w-[64ch] text-[var(--pcb-body-size)] leading-[1.65]",
};

export default portraitStyles;
