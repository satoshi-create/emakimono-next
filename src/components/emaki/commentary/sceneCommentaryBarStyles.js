/**
 * Scene commentary bar — Tailwind utilities (migrated from SceneCommentaryBar.module.css).
 * Stable `scb-*` markers support descendant rules in globals.css and DnD selectors in useCommentaryBarShell.
 */

export const SCB_TITLE_LINE = "scb-title-line";
export const SCB_TITLE_BTN = "scb-title-btn";
export const SCB_TITLE_ACTIONS = "scb-title-actions";

const scb = {
  hasCommentaryBar:
    "[--commentary-bar-h:84px] lg:[--commentary-bar-h:88px] [--commentary-bar-full-h:var(--commentary-bar-h)]",

  bar:
    "scb-bar relative z-[60] flex w-full flex-col bg-[var(--bar-bg,rgba(255,252,246,0.92))] text-[var(--clr-text)] shadow-[0_-2px_16px_rgba(0,0,0,0.12)] backdrop-blur-[10px] [-webkit-backdrop-filter:blur(10px)] [font-family:var(--font-ui)] select-text [&_button]:select-none",

  header: "scb-header relative flex min-h-[var(--commentary-bar-h)] flex-col items-stretch",

  body:
    "scb-body flex min-w-0 flex-1 flex-col items-start justify-center gap-0.5 overflow-x-hidden overflow-y-auto overscroll-contain touch-pan-y w-full max-h-[28vh] px-3.5 pt-0.5 pb-1.5 text-left",

  titleLine: SCB_TITLE_LINE,
  titleBtn: SCB_TITLE_BTN,
  titleActions: SCB_TITLE_ACTIONS,

  sectionPageIndicator:
    "scb-section-page-indicator shrink-0 self-center ml-0.5 rounded-[var(--radius-badge,4px)] bg-slate-400/20 px-1.5 py-px text-[0.68rem] font-semibold leading-snug tracking-wide text-slate-600 whitespace-nowrap",

  title:
    "scb-title block min-w-0 max-w-full break-words text-[0.9rem] font-bold leading-snug [&_.tate-chu-yoko]:inline [&_.tate-chu-yoko]:[text-combine-upright:none] [&_.tate-chu-yoko]:[-webkit-text-combine:none]",

  bodyTextPanelRoot: "scb-body-text-panel block w-full min-w-0 overflow-visible",

  panelSceneTitle: "scb-panel-scene-title font-semibold",

  modeTabs:
    "scb-mode-tabs flex w-full min-w-0 shrink-0 flex-wrap items-center gap-x-2.5 gap-y-0 border-b border-[var(--bar-border,rgba(0,0,0,0.08))] px-3.5 pb-0 [box-sizing:border-box] [@media(pointer:coarse)]:gap-x-3 [@media(pointer:coarse)]:px-2.5",

  modeTab:
    "scb-mode-tab mb-[-1px] max-w-full flex-[0_1_auto] cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap rounded-none border-none border-b-2 border-b-transparent bg-transparent px-0.5 pt-1 pb-1.5 text-[0.7rem] leading-snug text-[var(--clr-text-muted,#666)] transition-[color,border-color] duration-150 ease-out [font-family:var(--font-ui)] hover:text-[var(--clr-text)] focus-visible:text-[var(--clr-text)] [@media(pointer:coarse)]:px-0.5 [@media(pointer:coarse)]:pt-1.5 [@media(pointer:coarse)]:pb-2 [@media(pointer:coarse)]:text-xs",

  modeTabActive:
    "scb-mode-tab-active border-b-[var(--era-accent,#ff8c77)] bg-transparent font-semibold text-[var(--clr-text)]",

  bodyText:
    "scb-body-text block overflow-visible text-[0.82rem] leading-normal text-[var(--bar-text,#333)] [font-family:var(--font-story)]",

  gendaibun:
    "scb-gendaibun block overflow-visible text-[0.82rem] leading-normal text-[var(--bar-text,#333)] [font-family:var(--font-story)]",

  bodyTextClassical: "scb-body-text-classical leading-[1.7] [font-family:var(--font-story)]",

  closeBtn:
    "scb-close-btn z-[1] flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border-none bg-transparent text-base text-[var(--clr-text-muted,#666)] transition-[color,transform] duration-200 ease-out hover:scale-110 hover:text-[var(--clr-accent)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",

  utilityActions:
    "scb-utility-actions flex w-full shrink-0 items-center justify-between gap-0.5 border-t border-black/[0.06] px-2 pb-1 [@media(pointer:coarse)]:gap-1 [@media(pointer:coarse)]:px-1.5 [@media(pointer:coarse)]:pb-1.5",

  utilityActionsEnd:
    "scb-utility-actions-end ml-auto flex shrink-0 items-center gap-[inherit]",

  listBtn:
    "scb-list-btn z-[1] flex h-8 w-8 shrink-0 items-center justify-center text-base text-[var(--clr-text-muted,#666)] transition-[color,transform] duration-200 ease-out hover:scale-110 hover:text-[var(--clr-accent)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",

  listBtnActive: "scb-list-btn-active scale-110 text-[var(--clr-accent)]",

  reopenBar:
    "scb-reopen-bar relative z-[60] flex w-full flex-wrap items-center justify-end gap-2 bg-transparent p-1.5 px-3 shadow-none backdrop-blur-none pointer-events-none [-webkit-backdrop-filter:none]",

  reopenBtn:
    "scb-reopen-btn pointer-events-auto inline-flex max-w-[min(72vw,280px)] items-center gap-1.5 overflow-hidden rounded-[var(--radius-control,6px)] border-none bg-[var(--bar-surface-solid,#fff)] px-3 py-1.5 text-[0.78rem] font-bold whitespace-nowrap text-[var(--clr-accent)] opacity-92 shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition-[transform,box-shadow,opacity] duration-200 ease-out [font-family:var(--font-ui)] hover:-translate-y-px hover:opacity-100 hover:shadow-[0_1px_4px_rgba(0,0,0,0.08)]",

  reopenBtnLabel: "scb-reopen-btn-label min-w-0 overflow-hidden text-ellipsis whitespace-nowrap",

  wrap: "scb-wrap relative data-[fullscreen=true]:absolute data-[fullscreen=true]:bottom-0 data-[fullscreen=true]:inset-x-0 z-[60] w-full overscroll-contain touch-pan-y",

  dragging: "scb-wrap-dragging",

  ltr: "scb-ltr",

  floatCloseBtn:
    "scb-float-close-btn relative z-[2] inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[0.9rem] text-[var(--clr-text-muted,#666)] transition-[color,transform] duration-200 ease-out hover:scale-[1.08] hover:text-[var(--clr-accent)] [@media(pointer:coarse)]:h-[30px] [@media(pointer:coarse)]:w-[30px]",

  moreHint:
    "scb-more-hint inline-block cursor-pointer align-baseline ml-[0.35rem] rounded-[var(--radius-control,6px)] border border-[var(--clr-accent)] bg-[var(--era-soft-bg,rgba(255,140,119,0.12))] px-2.5 py-0.5 text-[0.78rem] font-bold leading-normal whitespace-nowrap text-[var(--clr-accent)] transition-[background,color] duration-200 ease-out hover:bg-[var(--clr-accent)] hover:text-white",

  indexTabs:
    "scb-index-tabs flex items-center gap-1.5 overflow-x-auto whitespace-nowrap px-1 pb-1.5 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",

  indexTab:
    "scb-index-tab shrink-0 cursor-pointer rounded-[var(--radius-control,6px)] border border-[var(--bar-border,rgba(0,0,0,0.08))] bg-transparent px-[9px] py-1 text-[0.72rem] font-semibold leading-snug whitespace-nowrap text-[var(--clr-text-muted)] transition-[background,color,border-color] duration-150 ease-out [font-family:var(--font-ui)] hover:text-[var(--clr-text)] focus-visible:text-[var(--clr-text)]",

  indexTabActive:
    "scb-index-tab-active border-[var(--era-accent,#ff8c77)] bg-[var(--era-soft-bg,rgba(255,140,119,0.12))] text-[var(--clr-text)]",

  sectionIndex:
    "scb-section-index flex max-h-[min(300px,44vh)] flex-col gap-1 overflow-y-auto overscroll-contain touch-pan-y bg-white px-2 pb-1 pt-1.5",

  modalSectionIndex:
    "scb-section-index-modal max-h-none gap-2.5 px-3.5 pb-6 pt-2.5 [&_.scb-index-item]:items-start [&_.scb-index-item]:gap-3 [&_.scb-index-item]:rounded-lg [&_.scb-index-item]:border [&_.scb-index-item]:border-slate-900/10 [&_.scb-index-item]:border-l-[3px] [&_.scb-index-item]:border-l-transparent [&_.scb-index-item]:bg-white [&_.scb-index-item]:p-2.5 [&_.scb-index-item-active]:border-l-[var(--era-accent,#ff8c77)] [&_.scb-index-main]:items-start [&_.scb-index-main]:gap-3 [&_.scb-index-thumb-wrap]:h-[68px] [&_.scb-index-thumb-wrap]:w-[120px] [&_.scb-index-thumb]:h-full [&_.scb-index-thumb]:w-full [&_.scb-index-thumb]:bg-slate-100 [&_.scb-index-title]:line-clamp-2 [&_.scb-index-title]:whitespace-normal [&_.scb-index-title]:text-[0.9rem] [&_.scb-index-desc]:mt-0.5 [&_.scb-index-desc]:line-clamp-2 [&_.scb-index-desc]:text-[0.78rem] [&_.scb-index-desc]:text-slate-600",

  indexItem:
    "scb-index-item flex w-full cursor-pointer items-center gap-2 rounded-lg border border-transparent border-l-[3px] border-l-transparent bg-transparent px-2.5 py-2 text-left transition-[background,border-color] duration-150 ease-out hover:bg-slate-900/[0.04]",

  indexItemActive:
    "scb-index-item-active border-l-[var(--era-accent,#ff8c77)] bg-[var(--era-soft-bg,rgba(255,140,119,0.12))]",

  indexMain:
    "scb-index-main flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 border-none bg-transparent p-0 text-left text-inherit [font:inherit]",

  indexThumbWrap:
    "scb-index-thumb-wrap relative h-[50px] w-[88px] shrink-0 overflow-hidden rounded-md bg-[var(--bar-subtle-bg,#f0ece6)]",

  indexThumb:
    "scb-index-thumb block h-full w-full rounded-none bg-[var(--bar-subtle-bg,#f0ece6)] object-cover object-left",

  indexChapterBadge:
    "scb-index-chapter-badge pointer-events-none absolute bottom-1 left-1 rounded px-[5px] py-px text-[0.65rem] font-bold leading-snug text-white bg-slate-900/[0.82] [font-variant-numeric:tabular-nums]",

  indexText: "scb-index-text flex min-w-0 flex-1 flex-col gap-0.5",

  indexTitle:
    "scb-index-title overflow-hidden text-ellipsis whitespace-nowrap text-[0.82rem] font-bold text-[var(--clr-text)]",

  indexDesc:
    "scb-index-desc line-clamp-2 overflow-hidden text-[0.72rem] leading-snug text-[var(--clr-text-muted)] whitespace-normal",

  indexCurrent:
    "scb-index-current shrink-0 rounded-[var(--radius-badge,4px)] bg-[var(--clr-accent)] px-2 py-0.5 text-[0.65rem] font-bold text-white",

  genjiGuidePill:
    "scb-genji-guide-pill ml-0.5 inline-flex shrink-0 items-center gap-[3px] rounded-none border-none bg-transparent px-0 py-0.5 text-[0.72rem] font-semibold leading-normal whitespace-nowrap text-[var(--clr-text-muted,#666)] no-underline transition-colors duration-200 ease-out [font-family:var(--font-ui)] hover:bg-transparent hover:text-[var(--era-accent,#ff8c77)] hover:underline focus-visible:text-[var(--era-accent,#ff8c77)] focus-visible:underline [@media(pointer:coarse)]:py-1.5 [@media(pointer:coarse)]:text-[0.78rem]",
};

export default scb;