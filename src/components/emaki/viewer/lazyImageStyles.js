// 絵巻シーン画像（遅延読み込み）専用スタイル（Tailwind CSS + li-* 安定マーカー）
// :global(> span) / :global(> div) の背景色・max-width 強制は globals.css（@layer 外）で管理。
export const styles = {
  wrapper: "li-wrapper relative shrink-0 w-full max-w-full min-w-0 h-full overflow-hidden bg-[#f5f0e6]",
  skeleton: "absolute top-0 left-0 w-full h-full z-[2] bg-[#f5f0e6]",
  imageReady: "opacity-100",
};

export default styles;
