// ホーム用サイドバー専用スタイル（Tailwind CSS + sh-* 安定マーカー）
// active 連動・疑似要素(::after / scrollbar)・768px @media は globals.css（@layer 外）で管理。
export const styles = {
  wrapper:
    "sh-wrapper fixed inset-0 w-full h-[100dvh] m-0 p-0 bg-[#000000cc] z-[555] opacity-0 invisible pointer-events-none [transition:opacity_0.25s_ease,visibility_0.25s_ease]",
  active: "sh-active",
  aside:
    "sh-aside absolute inset-0 flex flex-col items-stretch w-full h-full m-0 p-0 box-border bg-[#111] rounded-none shadow-none [font-family:var(--title-font)] capitalize overflow-hidden translate-x-full transition-transform duration-[250ms] ease-out",
  navLink: "sh-nav-link text-center",
  linksNameAlpha:
    "sh-links-name-alpha text-[20px] text-[var(--clr-white)] transition-[var(--transition)] flex items-center gap-x-[5px]",
  submenu:
    "grid grid-cols-[auto] place-items-center text-[1.2rem] leading-[2]",
  sublinksName:
    "transition-[var(--transition)] p-[0.4rem] text-[var(--clr-white)]",
  closebtn:
    "sh-closebtn absolute text-[var(--clr-white)] top-[max(1rem,env(safe-area-inset-top,0px))] right-[max(1rem,env(safe-area-inset-right,0px))] z-[100]",
  closeIcon: "w-[2.5rem] h-[2.5rem]",
  sidebarActions:
    "sh-sidebar-actions grid justify-items-center gap-y-[1rem] w-full shrink-0 pt-0 px-[1.5rem] pb-[max(2rem,env(safe-area-inset-bottom,0px))]",
  contactLink:
    "inline-flex items-center gap-x-[0.5rem] no-underline text-[var(--clr-white)] text-[1rem] transition-[var(--transition)] hover:text-[var(--clr-accent-02)]",
  contactIcon: "w-[1.25rem] h-[1.25rem]",
  navLinks:
    "sh-nav-links grid justify-items-center content-start gap-y-[10px] w-full flex-1 min-h-0 overflow-y-auto m-0 pt-[calc(2rem+2.5rem)] px-[1.5rem] pb-[2rem] list-none",
  navGroup: "w-full list-none",
  groupLabel:
    "block text-[0.75rem] text-[rgba(255,255,255,0.55)] tracking-[0.05em] mt-[0.75rem] mx-0 mb-[0.35rem] uppercase text-center",
  subLinks: "grid justify-items-center gap-y-[8px] list-none p-0 m-0",
  socialLinks:
    "text-[var(--clr-accent-02)] gap-x-[20px] grid text-[20px] [grid-auto-flow:column]",
  socialLinksIcon:
    "text-[var(--clr-accent-02)] transition-[var(--transition)] hover:opacity-60",
};

export default styles;
