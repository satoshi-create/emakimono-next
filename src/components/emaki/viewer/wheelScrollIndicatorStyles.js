// ホイールスクロール案内トースト専用スタイル（Tailwind CSS + wsi-* 安定マーカー）
// @keyframes wsi-toast-fade-in-out / 767px以下非表示 @media は globals.css（@layer 外）で管理。
export const styles = {
  toastContainer:
    "wsi-toast-container fixed bottom-[80px] left-1/2 -translate-x-1/2 z-[1000] pointer-events-none",
  toast:
    "wsi-toast bg-[rgba(0,0,0,0.85)] text-white py-[12px] px-[24px] rounded-none text-[14px] leading-[1.5] text-center shadow-[0_4px_12px_rgba(0,0,0,0.3)]",
  subText: "text-[12px] opacity-80 mt-[4px]",
};

export default styles;
