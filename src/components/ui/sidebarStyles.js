// サイドバー専用スタイル（Tailwind CSS）
export const styles = {
  openbtn:
    "absolute top-[1%] right-[1%] z-[10] transition-[var(--transition)] text-[var(--clr-grey-light)] hover:text-[var(--clr-accent-02)]",
  openbtnicon: "text-[calc(20px+(30-20)*((100vh-375px)/(1080-375)))]",
  sidebar:
    "hidden p-[2rem] z-[200] absolute right-0 top-0 h-full w-[400px] shadow-[var(--shadowR)] bg-white overflow-scroll",
  closebtn: "absolute top-[1rem] right-[1rem]",
  navheader:
    "text-[calc(16px+(22-16)*((100vh-375px)/(1080-375)))] mb-[2rem] [font-family:var(--title-font)] text-center",
  tabConteiner: "flex justify-center gap-x-[2rem] mb-[2rem]",
  tabBtn: "text-[var(--mokuji-size)] [font-family:var(--title-font)]",
  activeBtn:
    "text-[var(--clr-accent-02)] shadow-[0_4px_var(--clr-accent-02)]",
  navlink:
    "[font-family:var(--text-font)] transition-[var(--transition)] text-[var(--mokuji-size)] cursor-pointer hover:opacity-60 hover:text-[var(--clr-accent-02)]",
  open: "block",
  tabmenu: "text-[var(--mokuji-size)] [font-family:var(--text-font)]",
  source: "list-disc list-inside",
  mokuji: "list-disc list-inside",
  sourceLink:
    "transition-[var(--transition)] hover:opacity-60 hover:text-[var(--clr-accent-02)]",
};

export default styles;
