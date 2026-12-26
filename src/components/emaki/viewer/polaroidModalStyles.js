// ポラロイドモーダル・リアクション行専用スタイル（Tailwind CSS + pm-* 安定マーカー）
// @media (orientation: landscape) and (max-height: 560px) 連動は globals.css（@layer 外）で管理。
export const styles = {
  messagePresetRow:
    "pm-message-preset-row flex items-center justify-center gap-[8px] w-full mt-[8px] mx-auto mb-[4px]",
  messagePresetEmojiBtn:
    "pm-message-preset-emoji-btn w-[34px] h-[34px] rounded-[2px] text-[17px] inline-flex items-center justify-center border border-transparent bg-[rgba(255,255,255,0.55)] cursor-pointer p-0 leading-none shrink-0 [transition:transform_0.15s_ease,background_0.15s_ease,border-color_0.15s_ease,box-shadow_0.15s_ease] hover:bg-[rgba(255,255,255,0.88)] hover:border-[#c9c4b8]",
  messagePresetEmojiBtnActive:
    "border-[#2c3e50] bg-[rgba(44,62,80,0.1)] shadow-[0_0_0_1px_rgba(44,62,80,0.18)] scale-[1.08]",
};

export default styles;
