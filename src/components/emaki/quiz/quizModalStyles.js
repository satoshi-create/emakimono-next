// 観察力クイズ モーダル用スタイル（Tailwind CSS + qm-* 安定マーカー）
// @keyframes slideUp・data属性連動・子孫セレクタ・メディアクエリは globals.css の .qm-* 規則で管理。
export const styles = {
  overlay: "qm-overlay fixed inset-0 z-[1100] flex items-end justify-center pb-[12vh]",
  backdrop: "fixed inset-0 bg-black/40 cursor-pointer -z-[1]",
  modal: "qm-modal",
  modalHeader:
    "qm-modal-header shrink-0 flex items-center justify-between gap-2 pt-4 px-5 pb-2",
  modalBody:
    "qm-modal-body flex-1 min-h-0 overflow-y-auto [-webkit-overflow-scrolling:touch] overscroll-contain px-5 pb-4",
  modalFooter:
    "qm-modal-footer shrink-0 pt-3 px-5 pb-[1.15rem] border-t border-[rgba(20,20,20,0.08)] bg-[rgba(255,255,255,0.98)]",
  closeBtn:
    "shrink-0 bg-transparent border-0 text-[1.125rem] cursor-pointer text-[var(--clr-text-muted)] py-[0.35rem] px-2 leading-none rounded-none hover:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--clr-accent)] focus-visible:outline-offset-2",
  title: "text-[0.9375rem] font-semibold text-[var(--clr-text-muted)] m-0",
  progress: "text-[0.75rem] text-[var(--clr-text-muted)] m-0 mb-3",
  questionMetaHeader: "flex items-center justify-between mb-2 px-5 pb-4",
  questionCounter: "text-[13px] text-[#718096]",
  correctRateBadge:
    "text-[11px] font-semibold text-[#4a5568] bg-[#edf2f7] py-[2px] px-2 rounded-none tracking-[0.02em]",
  prompt: "font-[var(--font-story)] text-base leading-[1.55] m-0 mb-4 font-medium",
  choices: "flex flex-col gap-2 m-0 mb-4 p-0 list-none",
  choice:
    "block w-full text-left py-[0.7rem] px-[0.85rem] rounded-none border border-[rgba(20,20,20,0.12)] bg-[var(--clr-surface)] font-[var(--font-ui)] text-[0.875rem] leading-[1.4] cursor-pointer transition-[border-color,background] duration-150 hover:not-disabled:border-[var(--clr-accent)] focus-visible:outline-2 focus-visible:outline-[var(--clr-accent)] focus-visible:outline-offset-2 disabled:cursor-default",
  choiceCorrect: "border-[var(--clr-accent-green)] bg-[rgba(84,137,106,0.12)]",
  choiceWrong: "border-[#c45c5c] bg-[rgba(196,92,92,0.1)]",
  choiceMuted: "opacity-55",
  feedback: "m-0 py-3 px-[0.85rem] rounded-none bg-[var(--clr-surface)]",
  feedbackLabel: "text-[0.8125rem] font-bold m-0 mb-[0.35rem]",
  feedbackCorrect: "text-[var(--clr-accent-green)]",
  feedbackWrong: "text-[#c45c5c]",
  explanation:
    "font-[var(--font-story)] text-[0.875rem] leading-[1.55] m-0 text-[var(--clr-text)]",
  actions: "flex flex-wrap gap-2 justify-end",
  btn: "font-[var(--font-ui)] text-[0.875rem] py-[0.55rem] px-[0.95rem] rounded-[2px] border-0 cursor-pointer leading-[1.2] focus-visible:outline-2 focus-visible:outline-[var(--clr-accent)] focus-visible:outline-offset-2",
  btnPrimary: "bg-[var(--clr-accent)] text-white hover:brightness-[0.96]",
  btnSecondary:
    "bg-transparent text-[var(--clr-text)] border border-[rgba(20,20,20,0.18)] hover:border-[var(--clr-accent)]",
  btnJump:
    "bg-[rgba(84,137,106,0.14)] text-[var(--clr-accent-green)] border border-[rgba(84,137,106,0.35)] mr-auto",
  resultLinks: "m-0 mb-1 py-3 px-[0.85rem] rounded-none bg-[var(--clr-surface)]",
  resultLinksTitle: "text-[0.75rem] font-semibold text-[var(--clr-text-muted)] m-0 mb-2",
  resultLinkList: "list-none m-0 p-0 flex flex-col gap-[0.4rem]",
  resultLink:
    "block text-[0.875rem] font-semibold text-[var(--clr-link)] no-underline py-[0.35rem] hover:underline hover:text-[var(--clr-accent)]",
  resultRank:
    "font-[var(--font-story)] text-[1.35rem] font-bold mt-1 mb-[0.35rem] text-[var(--clr-text)]",
  resultScore: "text-[15px] text-[#718096] mb-3",
  distributionContainer:
    "bg-[#f7fafc] border border-[#edf2f7] rounded-none pt-3 px-[10px] pb-[10px] mb-5",
  distributionTopText: "qm-dist-top-text text-[12px] text-[#4a5568] text-center mb-[10px]",
  distributionBarWrapper: "flex items-end justify-around h-[64px] gap-1",
  distributionCol: "flex flex-col items-center flex-1 h-full justify-end",
  distributionColPct: "qm-dist-col-pct text-[9px] text-[#a0aec0] mb-[2px]",
  distributionBarTrack: "w-full max-w-[28px] h-[38px] bg-[#e2e8f0] rounded-none flex items-end overflow-hidden",
  distributionBarFill: "qm-dist-bar-fill w-full bg-[#cbd5e0] rounded-none transition-[height] duration-300 ease",
  distributionColLabel: "qm-dist-col-label text-[10px] text-[#718096] mt-[3px] flex items-center gap-[1px]",
  distributionColUser: "qm-dist-col-user",
  userScorePin: "text-[#e53e3e] text-[9px]",
  fabWrap: "qm-fab-wrap",
  fab: "qm-fab inline-flex items-center justify-center gap-[0.4rem] py-2 px-[0.85rem] border-0 rounded-[var(--radius-control,6px)] bg-[rgba(255,255,255,0.92)] shadow-[0_1px_6px_rgba(0,0,0,0.12)] text-[var(--clr-text)] font-[var(--font-ui)] text-[0.8125rem] font-semibold cursor-pointer transition-[opacity,transform] duration-200 mb-2 hover:-translate-y-[1px] focus-visible:outline-2 focus-visible:outline-[var(--clr-accent)] focus-visible:outline-offset-2",
  fabHidden: "opacity-0 pointer-events-none",
  fabIcon: "qm-fab-icon text-[var(--clr-accent)] text-[0.95rem] shrink-0",
  fabLabel: "whitespace-nowrap",
  fabIconOnly: "qm-fab-icon-only",
  fabLabelSrOnly: "sr-only",
  resultNavigationContainer: "mt-4 bg-[#f8fafc] rounded-none p-[14px] border border-[#e2e8f0]",
  seriesSection: "mb-3",
  seriesPillGrid: "grid grid-cols-2 gap-2 mt-2",
  seriesPill:
    "flex items-center justify-center py-2 px-[10px] text-[13px] font-semibold rounded-none bg-white text-[#2563eb] border border-[#bfdbfe] no-underline transition-all duration-200 text-center hover:bg-[#eff6ff] hover:border-[#3b82f6]",
  seriesPillActive: "bg-[#e2e8f0] text-[#475569] border-[#cbd5e1] cursor-default",
  seriesPillCompleted:
    "bg-[#f1f5f9] text-[#475569] border-[#cbd5e1] hover:bg-[#e2e8f0] hover:border-[#94a3b8] hover:text-[#1e293b]",
  recommendSection: "mt-3 pt-[10px] border-t border-dashed border-[#cbd5e1]",
  recommendGrid: "flex flex-col gap-[6px] mt-[6px]",
  recommendCard:
    "block py-2 px-[10px] bg-white border border-[#e2e8f0] rounded-none no-underline text-[13px] text-[#1e293b] font-medium transition-[background] duration-150 hover:bg-[#f1f5f9]",
  subNavigationLinks:
    "mt-3 pt-2 border-t border-[#e2e8f0] flex items-center justify-center text-[12px] gap-[6px]",
  subNavLink: "text-[#64748b] underline hover:text-[#334155]",
  subNavDivider: "text-[#cbd5e1]",
  reviewSection: "mt-3 mb-4",
  reviewTitle: "m-0 mb-[0.6rem] text-[0.8125rem] font-semibold text-[var(--clr-text-muted)]",
  reviewList: "list-none m-0 p-0 flex flex-col gap-[0.55rem]",
  reviewItem:
    "flex flex-col gap-[0.4rem] py-[0.7rem] px-[0.8rem] rounded-none bg-[var(--clr-surface)] border border-[rgba(20,20,20,0.06)] min-w-0",
  reviewHeader: "flex items-center gap-[0.4rem]",
  reviewQNum:
    "inline-flex items-center justify-center min-w-[1.75rem] h-[1.35rem] px-[0.35rem] rounded-none text-[0.7rem] font-bold tracking-[0.02em] text-[var(--clr-text-muted)] bg-[rgba(20,20,20,0.05)]",
  reviewStatusCorrect: "text-[0.85rem] font-bold text-[var(--clr-accent-green)] leading-none",
  reviewStatusWrong: "text-[0.85rem] font-bold text-[#c45c5c] leading-none",
  reviewQuestionText:
    "m-0 text-[0.8125rem] leading-[1.45] text-[var(--clr-text)] [overflow-wrap:anywhere] break-words",
  reviewJumpBtn:
    "self-start inline-flex items-center gap-[0.2rem] mt-[0.1rem] py-[0.35rem] px-3 rounded-[2px] text-[0.75rem] font-semibold cursor-pointer bg-[rgba(84,137,106,0.14)] text-[var(--clr-accent-green)] border border-[rgba(84,137,106,0.35)] hover:bg-[rgba(84,137,106,0.22)]",
};

export default styles;
