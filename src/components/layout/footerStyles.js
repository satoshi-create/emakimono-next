// フッター専用スタイル（Tailwind CSS）
export const styles = {
  footer: "relative z-[25] bg-black h-[30vh] grid",
  favicon: "w-[20px] h-auto",
  title:
    "[grid-row:2] justify-self-center self-end text-[var(--clr-white)] text-[clamp(1.0625rem,0.9542rem+0.4622vw,1.25rem)] [font-family:var(--font-story)] font-medium tracking-[0.02em] normal-case mb-[1rem] flex gap-x-[0.5rem]",
  navlinks: "[grid-row:4] justify-self-center self-start w-1/2",
  copyright:
    "[grid-row:4] justify-self-center self-end text-[clamp(0.5625rem,0.3819rem+0.7704vw,0.875rem)] text-[var(--clr-white)] mb-[0.5rem]",
};

export default styles;
