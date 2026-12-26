// 絵巻ナビゲーション専用スタイル（Tailwind CSS + en-* 安定マーカー）
// scrollbar / data-commentary-float / 480px @media / hover:hover 連動は globals.css（@layer 外）で管理。
export const styles = {
  container:
    "en-container absolute left-1/2 -translate-x-1/2 z-[80] flex justify-center items-center max-w-[calc(100vw-env(safe-area-inset-left,0px)-env(safe-area-inset-right,0px)-2rem)] overflow-x-auto overflow-y-hidden [-webkit-overflow-scrolling:touch] [scrollbar-width:none]",
  prt: "en-prt bottom-[calc(2%+var(--commentary-bar-full-h,var(--commentary-bar-h,0px))+env(safe-area-inset-bottom,0px))] gap-x-2 rounded-[2rem] flex items-center",
  land: "en-land bottom-[calc(4%+var(--commentary-bar-full-h,var(--commentary-bar-h,0px))+env(safe-area-inset-bottom,0px))] gap-x-2 bg-[#b1b1b100] rounded-[2rem] py-2 px-4",
  bcg: "bg-[#cdcdcdad]",
  button: "en-button transition-[var(--transition)]",
};

export default styles;
