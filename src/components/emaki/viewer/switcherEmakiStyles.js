// チャプターオーバーレイ専用スタイル（Tailwind CSS + se-* 安定マーカー）
// :global(button)・.ltr・767px以下非表示 @media は globals.css（@layer 外）で管理。
export const styles = {
  chapterbox:
    "se-chapterbox absolute top-[12px] right-[12px] z-[25] inline-flex flex-row items-center gap-[10px] bg-[rgba(255,255,255,0.55)] backdrop-blur-[2px] [-webkit-backdrop-filter:blur(2px)] border border-[rgba(120,113,108,0.18)] shadow-[0_1px_6px_rgba(0,0,0,0.06)] rounded-[2px] py-[5px] pr-[12px] pl-[16px] w-max max-w-[min(88vw,640px)] box-border",
  ltr: "se-ltr",
  chapter:
    "m-0 [writing-mode:horizontal-tb] [text-orientation:mixed] text-[clamp(0.82rem,1.15vw,0.95rem)] font-bold leading-[1.3] text-[#1c1917] [text-shadow:0_1px_2px_rgba(255,255,255,0.85),0_0_6px_rgba(255,255,255,0.6)] cursor-pointer whitespace-nowrap overflow-hidden text-ellipsis min-w-0",
};

export default styles;
