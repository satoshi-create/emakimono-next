// フルスクリーン補助コンポーネント専用スタイル（Tailwind CSS + fsc-* 安定マーカー）
// グラデーション文字（.fsc-fullscreen.fsc-right/left）・子要素 .rt は globals.css（@layer 外）で管理。
export const styles = {
  fullscreen: "fsc-fullscreen relative w-[80vw]",
  left: "fsc-left [grid-row:1] [grid-column:1] self-end",
  right: "fsc-right [grid-row:1] [grid-column:2] self-end",
  genjieslugBox: "absolute left-0 z-[50] top-[-20%] flex flex-row",
  genjieslugTitle:
    "fsc-genjieslug-title text-[clamp(3.75rem,2.0455rem+7.2727vw,7.5rem)] font-[var(--font-ui)] capitalize transition-[var(--transition)] [background-clip:text] [-webkit-background-clip:text] [-webkit-text-fill-color:transparent] hover:blur-[4px]",
  openIcon:
    "absolute bottom-[8%] right-[1%] z-[100] text-[1.3rem] text-white transition-[var(--transition)] hover:text-[var(--clr-accent-02)]",
  closeIcon:
    "absolute bottom-[8%] right-[1%] z-[100] text-[1.3rem] text-white transition-[var(--transition)] hover:text-[var(--clr-accent-02)]",
};

export default styles;
