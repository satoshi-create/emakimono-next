// ポラロイドボード専用スタイル（Tailwind CSS + pbv-* 安定マーカー）
// .pbv-card:hover .pbv-scroll-link および max-width: 767px @media 連動は globals.css（@layer 外）で管理。
export const styles = {
  page: "min-h-screen bg-[#f5f5f4] text-[#1c1917] flex flex-col [font-family:'Zen_Old_Mincho','Noto_Sans_JP',sans-serif]",
  header:
    "sticky top-0 z-[50] bg-[rgba(255,255,255,0.92)] backdrop-blur-[8px] border-b border-[#e7e5e4] py-[12px] px-[20px] flex flex-wrap items-center justify-between gap-[12px]",
  headerLeft: "flex items-center gap-[14px]",
  backLink:
    "text-[0.85rem] font-medium text-[#57534e] no-underline py-[6px] px-[12px] rounded-none border border-[#d6d3d1] bg-white [transition:background-color_0.15s,color_0.15s] hover:bg-[#f5f5f4] hover:text-[#1c1917]",
  title: "m-0 text-[1.1rem] font-bold tracking-[0.02em]",
  subtitle: "mt-[2px] m-0 text-[0.75rem] text-[#78716c]",
  headerRight: "flex items-center gap-[8px]",
  primaryBtn:
    "py-[8px] px-[16px] text-[0.85rem] font-semibold rounded-none border-none bg-[#1c1917] text-white cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.12)] [transition:background-color_0.15s,opacity_0.15s] hover:enabled:bg-[#44403c] disabled:opacity-40 disabled:cursor-not-allowed",
  saveSharedBtn:
    "py-[8px] px-[16px] text-[0.85rem] font-semibold rounded-none border-none bg-[#d97706] text-white cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.12)] hover:bg-[#b45309]",
  canvasOuter:
    "relative flex-1 w-full overflow-hidden cursor-grab touch-none select-none bg-[#f5f5f4] [background-image:radial-gradient(circle,rgba(120,113,108,0.28)_1.2px,transparent_1.2px)] [background-size:24px_24px]",
  canvasOuterPanning: "cursor-grabbing",
  canvasInner: "absolute left-0 top-0 w-0 h-0 origin-top-left",
  zoomControls:
    "fixed right-[20px] bottom-[20px] z-[40] flex items-center gap-[4px] py-[5px] px-[8px] bg-[rgba(255,255,255,0.94)] backdrop-blur-[8px] border border-[#d6d3d1] rounded-none shadow-[0_4px_14px_rgba(0,0,0,0.1)]",
  zoomBtn:
    "min-w-[28px] h-[28px] py-0 px-[8px] border-none rounded-none bg-transparent text-[#292524] text-[0.9rem] font-semibold cursor-pointer flex items-center justify-center hover:bg-[#f5f5f4]",
  zoomLabel:
    "min-w-[48px] text-center text-[0.78rem] font-semibold text-[#57534e] cursor-pointer py-[4px] px-[6px] rounded-none border-none bg-transparent hover:bg-[#f5f5f4] hover:text-[#1c1917]",
  emptyBox:
    "max-w-[440px] mt-[80px] mx-auto mb-0 py-[28px] px-[24px] bg-white rounded-none border border-[#e7e5e4] shadow-[0_4px_16px_rgba(0,0,0,0.05)] text-center",
  emptyTitle: "m-0 mb-[10px] text-[1.05rem] font-bold text-[#292524]",
  emptyText: "m-0 mb-[18px] text-[0.875rem] leading-[1.65] text-[#57534e]",
  emptyAction:
    "inline-block py-[9px] px-[18px] text-[0.875rem] font-semibold rounded-none bg-[#1c1917] text-white no-underline",
  card:
    "pbv-card absolute left-0 top-0 pt-[12px] px-[12px] pb-[14px] rounded-none shadow-[0_6px_18px_rgba(0,0,0,0.12)] cursor-grab touch-none select-none [transition:box-shadow_0.15s] active:cursor-grabbing",
  cardSelected:
    "shadow-[0_12px_28px_rgba(0,0,0,0.2),0_0_0_2px_rgba(217,119,6,0.75)]",
  tape:
    "w-[56px] h-[14px] bg-[rgba(254,243,199,0.85)] border border-[rgba(253,230,138,0.7)] mt-[-20px] mx-auto mb-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.06)] pointer-events-none",
  deleteBtn:
    "absolute top-[6px] right-[6px] z-[10] w-[22px] h-[22px] rounded-[2px] border-none bg-[rgba(0,0,0,0.65)] text-white text-[13px] leading-none flex items-center justify-center cursor-pointer hover:bg-[rgba(0,0,0,0.8)]",
  photoBox: "relative overflow-hidden bg-[rgba(23,23,23,0.08)] pointer-events-none",
  captionBox: "mt-[8px] text-center",
  chapterText:
    "m-0 text-[11px] font-bold whitespace-nowrap overflow-hidden text-ellipsis",
  titleText:
    "mt-[2px] m-0 text-[10px] whitespace-nowrap overflow-hidden text-ellipsis",
  messageText:
    "mt-[3px] m-0 text-[10px] italic whitespace-nowrap overflow-hidden text-ellipsis",
  memoBox: "mt-[8px] pt-[6px] border-t border-[rgba(0,0,0,0.1)]",
  memoInput:
    "w-full box-border text-[11px] leading-[1.4] bg-[rgba(255,255,255,0.72)] text-[#292524] border border-[rgba(0,0,0,0.08)] rounded-none py-[4px] px-[6px] resize-none [font-family:inherit] focus:outline-none focus:border-[#d97706] focus:bg-white",
  cardFooter: "mt-[6px] flex justify-end",
  scrollLink:
    "pbv-scroll-link inline-flex items-center gap-[2px] text-[10px] leading-none tracking-[0.02em] no-underline py-[3px] px-[7px] rounded-[2px] border border-current bg-[rgba(255,255,255,0.35)] opacity-[0.62] [transition:opacity_0.15s_ease,background-color_0.15s_ease] hover:opacity-[0.95] hover:bg-[rgba(255,255,255,0.65)]",
  collabCreateBtn:
    "inline-flex items-center gap-[6px] py-[7px] px-[14px] rounded-[2px] border border-[#d97706] bg-[#fffbeb] text-[#b45309] text-[12px] font-bold cursor-pointer [transition:background_0.15s_ease,transform_0.1s_ease] hover:enabled:bg-[#fef3c7] disabled:opacity-50 disabled:cursor-not-allowed",
  collabBanner:
    "flex flex-wrap items-center justify-between gap-[10px] py-[8px] px-[16px] [background:linear-gradient(90deg,#fffbeb_0%,#fef3c7_100%)] border-b border-[#fcd34d] text-[#78350f] text-[12px] z-[20]",
  collabBannerLeft: "flex flex-wrap items-center gap-[8px]",
  collabBadge:
    "inline-flex items-center gap-[4px] py-[2px] px-[8px] rounded-[2px] bg-[#d97706] text-white text-[11px] font-bold",
  collabTitleInput:
    "border border-transparent bg-[rgba(255,255,255,0.7)] rounded-none py-[3px] px-[8px] text-[13px] font-bold text-[#451a03] min-w-[180px] focus:outline-none focus:border-[#d97706] focus:bg-white",
  collabBannerRight: "flex flex-wrap items-center gap-[8px]",
  authorNameInput:
    "border border-[#fbbf24] bg-white rounded-none py-[4px] px-[8px] text-[12px] text-[#1f2937] w-[130px] focus:outline-none focus:border-[#d97706]",
  collabMiniBtn:
    "py-[4px] px-[10px] rounded-none border border-[#d97706] bg-white text-[#92400e] text-[11px] font-semibold cursor-pointer hover:bg-[#fef3c7]",
  authorTag:
    "inline-block mt-[4px] py-[1px] px-[7px] rounded-[2px] bg-[#fef3c7] text-[#92400e] text-[10px] font-semibold tracking-[0.02em]",
  boardHeaderBar:
    "pbv-board-header-bar flex items-center justify-between gap-[8px] py-[8px] px-[16px] min-h-[48px] flex-nowrap",
  boardHeaderLeft: "flex items-center gap-[8px] min-w-0 flex-1",
  betaPill:
    "inline-flex items-center gap-[5px] py-[3px] px-[9px] rounded-[2px] text-[11px] font-bold tracking-[0.04em] text-[#92400e] bg-[#fef3c7] border border-[#f59e0b] whitespace-nowrap shrink-0",
  betaSubText: "pbv-beta-sub-text font-medium text-[10.5px]",
  modeSwitchGroup:
    "inline-flex items-center bg-[#f1f5f9] p-[3px] rounded-[2px] border border-[#cbd5e1] min-w-0",
  homeIconBtn:
    "inline-flex items-center justify-center w-[28px] h-[28px] rounded-[2px] border border-[#cbd5e1] bg-white text-[#1e293b] text-[13px] no-underline shrink-0",
  modeTabBtn:
    "pbv-mode-tab-btn inline-flex items-center gap-[4px] py-[4px] px-[10px] rounded-[2px] border-none text-[12px] font-medium bg-transparent text-[#64748b] cursor-pointer whitespace-nowrap",
  modeTabPersonalActive:
    "font-bold bg-white text-[#0f172a] shadow-[0_1px_3px_rgba(15,23,42,0.12)] cursor-default",
  modeTabPublicActive:
    "font-bold bg-[#dcfce7] text-[#166534] shadow-[0_1px_3px_rgba(22,101,52,0.14)] cursor-default",
  boardHeaderRight: "flex items-center gap-[8px] ml-auto shrink-0",
  exploreLinkBtn:
    "pbv-explore-link-btn inline-flex items-center py-[6px] px-[12px] rounded-[2px] border border-[#cbd5e1] bg-white text-[#1e293b] text-[12px] font-semibold no-underline whitespace-nowrap",
  menuWrap: "relative",
  hamburgerBtn:
    "inline-flex items-center justify-center w-[34px] h-[34px] rounded-none border border-[#cbd5e1] bg-white text-[#1e293b] text-[16px] cursor-pointer",
  dropdownMenu:
    "absolute right-0 top-[calc(100%+6px)] min-w-[200px] bg-white border border-[#e2e8f0] rounded-none shadow-[0_10px_25px_rgba(15,23,42,0.12)] p-[6px] z-[60] flex flex-col gap-[2px]",
  dropdownItem:
    "py-[8px] px-[12px] rounded-none text-[13px] text-[#1e293b] no-underline flex items-center gap-[8px]",
  dropdownDivider: "h-px bg-[#f1f5f9] my-[4px] mx-0",
  mobileOnlyMenuItem: "pbv-mobile-only-menu-item hidden",
};

export default styles;
