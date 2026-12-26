// 位置インジケーター専用スタイル（Tailwind CSS + pi-* 安定マーカー）
// data-commentary-float / @media(1023px, 1024px) 連動は globals.css（@layer 外）で管理。
export const styles = {
  container:
    "pi-container absolute left-1/2 -translate-x-1/2 z-[9] pointer-events-none [filter:drop-shadow(0_2px_6px_rgba(0,0,0,0.25))]",
  track:
    "pi-track w-[120px] h-[3px] bg-[rgba(128,128,128,0.4)] rounded-none relative flex items-center shadow-[0_0_0_1px_rgba(255,255,255,0.3),inset_0_1px_2px_rgba(0,0,0,0.15)]",
  indicator:
    "pi-indicator absolute top-1/2 left-0 w-[8px] h-[8px] bg-[rgba(60,60,60,0.85)] rounded-full -translate-y-1/2 transition-transform duration-100 ease-out shadow-[0_0_0_1.5px_rgba(255,255,255,0.5),inset_0_1px_1px_rgba(0,0,0,0.2)]",
};

export default styles;
