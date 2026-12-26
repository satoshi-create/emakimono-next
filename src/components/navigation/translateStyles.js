// 翻訳メニュー専用スタイル（Tailwind CSS + tr-* 安定マーカー）
// .tr-menu > a 連動は globals.css（@layer 外）で管理。
export const styles = {
  translate: "text-[rebeccapurple] relative [font-family:var(--my-font)]",
  btn: "transition-[var(--transition)] cursor-pointer hover:text-[var(--clr-accent-02)]",
  icon: "text-[2rem]",
  menu:
    "tr-menu absolute top-[2rem] left-0 w-max flex-col text-[1.2rem] leading-[2] bg-[var(--clr-white)]",
};

export default styles;
