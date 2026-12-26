// カードB専用スタイル（Tailwind CSS + cb-* 安定マーカー）
// 親 hover 連動・768px / 1024px @media は globals.css（@layer 外）で管理。
export const styles = {
  sectiondesc:
    "cb-sectiondesc [font-family:var(--text-font)] py-[1.5rem] px-0 text-[clamp(1rem,0.8844rem+0.4931vw,1.2rem)] w-[clamp(20rem,2.6656rem+73.9599vw,50rem)]",
  container: "cb-container flex flex-col gap-[2rem] py-[2rem] px-0",
  figure:
    "transition-[var(--transition)] bg-[rgb(184,109,109)] relative w-full h-[30vh]",
  image: "cb-image transition-[var(--transition)]",
  cardContainer: "cb-card-container",
  info:
    "cb-info top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center gap-y-[1rem] absolute transition-[var(--transition)] cursor-pointer w-full h-full opacity-80",
  title:
    "text-[3rem] [font-family:var(--text-font)] text-[var(--clr-white)] capitalize",
  two: "cb-two",
  three: "cb-three",
  four: "cb-four",
};

export default styles;
