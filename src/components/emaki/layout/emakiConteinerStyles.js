// 絵巻コンテナ専用スタイル（Tailwind CSS + ec-* 安定マーカー）
// html.fullscreen-enabled / data-commentary-float / scrollbar / .prt .entry-container 連動は globals.css（@layer 外）で管理。
export const styles = {
  land: "ec-land [grid-row:1] [grid-column:1] relative shadow-[0_5px_15px_rgba(0,0,0,0.1)] rounded-none min-w-0",
  prt: "ec-prt relative z-[26] flex-1 min-h-0 flex flex-col shadow-none bg-[#f5f0e6] min-w-0",
  container:
    "ec-container flex h-[var(--screen-height,75vh)] overflow-y-hidden overflow-x-[var(--overflow-x,auto)] [overflow-anchor:none] touch-pan-x touch-pan-y",
  containerPortraitSplit:
    "ec-container-split relative min-h-0 h-full flex-1 overflow-y-hidden overflow-x-[var(--overflow-x,auto)] [overflow-anchor:none] touch-pan-x touch-pan-y",
  EmakiConteiner_container__A_oLx:
    "!flex h-[var(--screen-height,75vh)] overflow-y-hidden overflow-x-[var(--overflow-x,auto)] relative shadow-[var(--shadow-1)]",
  emakiplayer:
    "absolute w-full h-full bg-[#ffc2c2e6] z-[100] rounded-none",
  rl: "flex-row-reverse",
  lr: "flex-row",
  palmMode:
    "ec-palm-mode cursor-grab select-none [-webkit-user-drag:none] active:cursor-grabbing",
};

export default styles;
