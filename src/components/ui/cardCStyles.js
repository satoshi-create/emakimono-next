// カードC専用スタイル（Tailwind CSS + cc-* 安定マーカー）
// .cc-box-edition 子孫セレクタ・768px〜1024px / 1025px+ @media は globals.css（@layer 外）で管理。
export const styles = {
  container: "flex flex-col gap-y-[1rem] h-[500px] overflow-y-auto",
  box:
    "cc-box grid [grid-template-columns:auto_minmax(0,1fr)] gap-x-[0.5rem] items-start transition-[var(--transition)] hover:opacity-60",
  boxEdition: "cc-box-edition flex flex-col gap-y-[0.5rem]",
  image: "cc-image rounded-none w-full max-w-[120px] h-auto block",
  metadata: "cc-metadata [font-family:var(--title-font2)] min-w-0",
  title: "cc-title text-[medium] font-bold break-all",
  author: "text-[small]",
};

export default styles;
