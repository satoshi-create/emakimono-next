// 検索結果カード専用スタイル（Tailwind CSS + cfsr-* 安定マーカー）
// 子孫セレクタ(.cfsr-single img / .cfsr-cat > *)・768px / 1024px @media は globals.css（@layer 外）で管理。
export const styles = {
  searchbox:
    "cfsr-searchbox grid [grid-template-columns:repeat(auto-fill,minmax(120px,1fr))] justify-center gap-[0.5rem]",
  card:
    "rounded-[var(--borderRadius)] relative transition-[var(--transition)] bg-white shadow-[var(--shadow-1)] hover:shadow-[var(--shadow-2)] hover:scale-[1.02]",
  single:
    "cfsr-single rounded-t-[var(--borderRadius)] relative transition-[var(--transition)] bg-[#7c7c7cc9] aspect-[16/9] cursor-pointer",
  footer: "cfsr-footer p-[0.5rem]",
  cat:
    "cfsr-cat flex justify-start gap-x-[0.5rem] text-[0.7rem] py-[0.5rem] px-0 [font-family:var(--title-font2)] font-medium",
  type: "cfsr-type",
  era: "cfsr-era",
  title:
    "cfsr-title font-semibold text-[0.8rem] text-[var(--clr-black)] [font-family:var(--title-font2)] normal-case",
  authorLink: "transition-[var(--transition)] hover:opacity-60",
  author:
    "cfsr-author font-normal text-[0.8rem] text-[var(--clr-black)] [font-family:var(--title-font2)] normal-case",
  desc: "text-[0.8rem] mt-[0.5rem] text-[rgb(112_112_112)]",
  viewemaki: "cfsr-viewemaki hidden",
  viewemakiBtn:
    "p-[0.5rem] rounded-[var(--borderRadius)] text-[0.9rem] font-semibold transition-[var(--transition)] [font-family:var(--text-font)] text-[var(--clr-accent-02)] border border-[var(--clr-accent-02)] bg-[var(--clr-white)] hover:text-[var(--clr-white)] hover:bg-[var(--clr-accent-02)]",
  keyword: "cfsr-keyword hidden",
  keywordLink:
    "text-[var(--clr-grey-light)] font-thin transition-[var(--transition)] cursor-pointer hover:opacity-50",
};

export default styles;
