// ポラロイドモーダル専用スタイル（Tailwind CSS + pm-* 安定マーカー）
// @keyframes / scrollbar / [data-polaroid-frame] / 横画面低高さ @media は globals.css の .pm-* 規則で管理。
export const styles = {
  overlay: "pm-overlay fixed inset-0 z-[1100] flex items-center justify-center p-4",
  backdrop: "fixed inset-0 border-0 bg-black/45 cursor-pointer -z-[1]",
  modalContent: "pm-modal-content w-full max-w-[420px] flex flex-col items-center",
  card: "pm-card",
  themeSelector: "pm-theme-selector flex items-center justify-center gap-3 mt-2 mb-1 order-3",
  themeDot:
    "pm-theme-dot w-[22px] h-[22px] rounded-[2px] border border-transparent cursor-pointer p-0 transition-[transform,box-shadow] duration-150 outline-none hover:scale-[1.08]",
  themeDotActive: "scale-[1.08] shadow-[0_0_0_1px_rgba(44,62,80,0.28)]",
  captionArea: "pm-caption-area flex flex-col items-center text-center mt-1 order-4",
  captionEditZone:
    "pm-caption-edit-zone w-full pb-2 mb-1 border-b border-[rgb(20_20_20/0.08)]",
  captionTitle:
    "pm-caption-title font-['Zen_Old_Mincho','Hina_Mincho',serif] text-[1.05rem] font-bold m-0 leading-[1.3]",
  captionSubtitle:
    "pm-caption-subtitle font-['Zen_Old_Mincho','Hina_Mincho',serif] text-[0.8rem] mt-[2px] mb-0 opacity-80",
  messagePresetRow:
    "pm-message-preset-row flex flex-nowrap justify-start gap-[5px] mt-2 mb-1 mx-auto w-full overflow-x-auto [scrollbar-width:none] [-webkit-overflow-scrolling:touch]",
  messagePresetChip:
    "border border-[#c9c4b8] bg-[rgba(255,255,255,0.72)] text-[#374151] rounded-[2px] py-1 px-[10px] text-[11px] leading-[1.35] whitespace-nowrap shrink-0 cursor-pointer transition-[background,border-color,box-shadow] duration-150 font-['Noto_Sans_JP',sans-serif] hover:bg-[rgba(255,255,255,0.95)] hover:border-[#a8a296]",
  messagePresetChipActive:
    "border-[#2c3e50] bg-[rgba(255,255,255,0.98)] shadow-[0_0_0_1px_rgba(44,62,80,0.22)] font-semibold",
  messageComposerRow:
    "pm-message-composer-row mt-1 mb-[2px] mx-auto w-full flex items-center gap-[6px]",
  messageInputWrap:
    "pm-message-input-wrap flex-[1_1_62%] min-w-0 flex items-center rounded-none py-[5px] px-2 transition-all duration-200 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]",
  messageInputWrapEmpty: "bg-[#f7f6f2] border-[1.5px] border-dashed border-[#b8b2a5]",
  messageInputWrapFilled: "bg-[rgba(255,255,255,0.85)] border border-[#d0ccc0]",
  messageInputIcon: "text-[12px] mr-[5px] opacity-65 select-none shrink-0",
  messageInputField:
    "pm-message-input-field flex-1 min-w-0 border-0 outline-none bg-transparent font-['Noto_Serif_JP',serif] text-[12px]",
  messageClearBtn:
    "border-0 bg-transparent cursor-pointer text-[11px] text-[#999] py-0 px-[2px] leading-none shrink-0",
  messageInputUnderline:
    "w-[90%] border-0 border-b border-dashed border-[rgba(100,100,100,0.35)] bg-transparent py-1 px-[6px] text-[0.825rem] font-['Zen_Old_Mincho','Hina_Mincho',serif] italic text-center mt-[6px] mx-auto mb-0 outline-none block focus:border-b-[rgba(40,40,40,0.7)]",
  cardFooterLine: "flex items-center justify-center mt-[6px] pt-1 text-[0.65rem] opacity-80",
  captionMessage:
    "font-['Zen_Old_Mincho','Hina_Mincho',serif] italic text-[0.9rem] mt-2 mb-0 break-all",
  cardFooter: "relative flex flex-col items-center justify-end mt-auto pt-2",
  brandText: "text-[0.65rem] flex items-center gap-1 m-0",
  urlText: "text-[0.55rem] mt-[2px] mb-0 opacity-75",
  qrPreview: "absolute right-0 bottom-0 w-8 h-8 object-contain",
  controlsArea:
    "flex flex-col gap-[0.35rem] p-0 mt-[6px] bg-transparent shadow-none rounded-none w-full",
  photoFrame:
    "aspect-[960/1280] max-h-[52vh] w-full relative overflow-hidden flex-1 min-h-0 bg-[rgb(20_20_20/0.06)] cursor-grab touch-none select-none active:cursor-grabbing",
  photoImage:
    "static block max-w-none pointer-events-none select-none [-webkit-user-drag:none]",
  photoPlaceholder:
    "w-full h-full flex items-center justify-center text-[0.875rem] text-[var(--clr-text-muted)]",
  panoramaStrip:
    "pm-panorama-strip flex items-center flex-row absolute left-1/2 top-1/2 origin-center will-change-transform",
  metaRow: "flex flex-col gap-[3px] shrink-0 pt-1 px-[2px] pb-0",
  siteBrand:
    "flex items-center gap-[5px] text-[0.675rem] tracking-[0.05em] text-[var(--clr-text-muted)]",
  siteFavicon: "w-3 h-3 object-contain opacity-85",
  sceneTitleLine:
    "font-[var(--font-classical)] text-[0.85rem] leading-[1.35] text-[var(--clr-text)] overflow-hidden text-ellipsis whitespace-nowrap",
  emakiTitleText: "font-semibold mr-[6px]",
  sceneTitleText: "text-[var(--clr-accent-02,#b25d38)] font-medium",
  sceneDescText:
    "font-[var(--font-ui)] text-[0.725rem] leading-[1.45] text-[var(--clr-text-muted)] [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden text-ellipsis m-0",
  messageInput:
    "w-[85%] min-h-0 resize-none border-0 border-b border-dashed border-[rgba(100,100,100,0.35)] bg-transparent py-1 px-[6px] text-[0.825rem] font-['Zen_Old_Mincho','Hina_Mincho',serif] italic text-center mt-[6px] mx-auto mb-0 outline-none block leading-[1.4] text-[var(--clr-text)] focus:outline-none focus:border-b-[rgba(40,40,40,0.7)] placeholder:text-[var(--clr-text-muted)]",
  headerCloseBtn:
    "pm-header-close-btn ml-auto w-7 h-7 rounded-[2px] border-0 bg-[rgb(255_255_255/0.72)] text-[var(--clr-text-muted,#666)] text-[0.85rem] leading-none inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors duration-150 hover:bg-[rgb(20_20_20/0.08)]",
  footer: "pm-footer flex flex-col gap-2 mt-1 w-full min-w-0 order-6",
  cardActionsZone: "pm-card-actions-zone w-full flex flex-col gap-2",
  primaryActionsRow: "pm-primary-actions-row flex items-center gap-2 w-full",
  boardDrawerToggle:
    "pm-board-drawer-toggle w-full flex items-center justify-between gap-2 h-9 px-3 rounded-none border border-[rgb(20_20_20/0.12)] bg-[rgb(255_255_255/0.92)] text-[var(--clr-text)] text-[0.78rem] font-semibold font-[var(--font-ui)] cursor-pointer transition-[background-color,border-color] duration-150 hover:bg-white hover:border-[rgb(20_20_20/0.2)]",
  boardDrawerChevron:
    "text-[0.7rem] leading-none text-[#64748b] transition-transform duration-150 shrink-0",
  boardDrawerChevronOpen: "rotate-180",
  boardDrawerPanel:
    "hidden flex-col gap-[6px] w-full pt-2 px-[10px] pb-[10px] rounded-none border border-[#fcd34d] bg-[#fffbeb]",
  boardDrawerPanelOpen: "!flex",
  footerTabs:
    "flex items-center gap-1 bg-[rgb(20_20_20/0.05)] p-[2px] rounded-none w-full",
  footerTabBtn:
    "flex-1 h-[26px] border-0 rounded-none bg-transparent text-[#6b7280] text-[0.72rem] font-semibold font-[var(--font-ui)] cursor-pointer whitespace-nowrap transition-all duration-150",
  footerTabBtnActive: "bg-white text-[var(--clr-text)] shadow-[0_1px_2px_rgb(0_0_0/0.08)]",
  footerRow: "flex items-center gap-[6px] w-full min-w-0",
  boardSelect:
    "pm-board-select flex-1 min-w-0 h-9 px-2 rounded-none border border-[#d97706] bg-white text-[#78350f] text-[0.78rem] font-semibold font-[var(--font-ui)] cursor-pointer text-ellipsis",
  publicPinBtn:
    "pm-public-pin-btn flex-none h-9 px-3 rounded-none border border-[#d97706] bg-[#fffbeb] text-[#b45309] text-[0.78rem] font-bold font-[var(--font-ui)] whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
  personalCompactBtn:
    "pm-personal-compact-btn flex-none h-9 px-[10px] rounded-none border border-[rgb(20_20_20/0.16)] bg-white text-[var(--clr-text)] text-[0.75rem] font-semibold font-[var(--font-ui)] whitespace-nowrap cursor-pointer",
  saveBtn:
    "pm-save-btn flex-1 py-2 px-[6px] text-[0.8rem] rounded-none whitespace-nowrap flex items-center justify-center box-border font-[var(--font-ui)] font-medium cursor-pointer border border-transparent bg-[var(--clr-accent)] text-white disabled:opacity-45 disabled:cursor-not-allowed",
  shareBtn:
    "pm-share-btn flex-[2] py-2 px-[6px] text-[0.775rem] rounded-none whitespace-nowrap flex items-center justify-center box-border bg-[#2c3e50] text-white border-0 font-medium cursor-pointer transition-opacity duration-150 gap-[6px] hover:not-disabled:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed",
  closeBtn:
    "pm-close-btn flex-1 py-2 px-[6px] text-[0.8rem] rounded-none whitespace-nowrap flex items-center justify-center box-border font-[var(--font-ui)] font-medium cursor-pointer border border-[rgb(20_20_20/0.15)] bg-transparent text-[var(--clr-text)]",
  hiddenCanvas: "fixed -left-[9999px] top-0 w-px h-px opacity-0 pointer-events-none",
  srOnly: "sr-only",
  shareSheetOverlay: "pm-share-sheet-overlay",
  shareSheetContent: "pm-share-sheet-content",
  shareSheetTitle: "text-[14px] font-semibold text-[#333] mb-1 text-center",
  shareOptionButton:
    "flex items-center justify-between w-full py-3 px-[14px] rounded-none border border-[#e0e0e0] bg-[#fafafa] text-[#222] text-[14px] cursor-pointer transition-all duration-150 text-left hover:bg-[#f0f0f0] hover:border-[#ccc]",
  shareOptionLabel: "font-medium",
  shareOptionDesc: "text-[12px] text-[#666]",
  shareCancelButton:
    "mt-[6px] p-[10px] w-full rounded-none border-0 bg-transparent text-[#888] text-[13px] cursor-pointer text-center hover:text-[#333]",
  landscapePreviewCol: "pm-landscape-preview-col w-full order-2",
  landscapeControlsCol: "pm-landscape-controls-col contents",
  layoutTabRow: "pm-layout-tab-row order-1 w-full box-border",
  feedbackToast: "pm-feedback-toast order-5 w-full",
};

export default styles;
