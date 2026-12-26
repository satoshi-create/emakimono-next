// 絵巻パンくずリスト専用スタイル（Tailwind CSS + eb-* 安定マーカー）
// 直下セレクタ(> *)・.eb-prt 連動は globals.css（@layer 外）で管理。
export const styles = {
  container:
    "eb-container grid [grid-template-columns:5vw_1fr_5vw] mb-[0.3rem]",
  breadcrumbs:
    "eb-breadcrumbs flex items-center flex-nowrap gap-[0.35rem] min-w-0 overflow-hidden whitespace-nowrap",
  prt: "eb-prt block mt-0 mr-0 mb-[0.3rem] ml-[0.1rem] min-w-0 overflow-hidden",
};

export default styles;
