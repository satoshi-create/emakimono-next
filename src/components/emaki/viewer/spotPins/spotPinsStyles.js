// SpotPins 専用スタイル（Tailwind CSS + sp-* 安定マーカー）
// 子孫セレクタ（.sp-hidden .sp-pin, .sp-pin* .sp-dot, .sp-like-slot button）および @media は globals.css の .sp-* 規則で管理。
export const styles = {
  layer:
    "absolute inset-0 pointer-events-none overflow-visible z-20 transition-opacity duration-200 ease-linear [--spot-edge-inset:4px]",
  hidden: "sp-hidden opacity-0",
  pin: "sp-pin",
  dot: "sp-dot shrink-0 w-[0.48em] h-[0.48em] rounded-full bg-[rgb(20_20_20)]",
  pinPower: "sp-pin-power border-[#4b2e83] border-l-[3px] border-l-[#4b2e83]",
  pinTemple: "sp-pin-temple border-[#b83227] border-l-[3px] border-l-[#b83227]",
  pinWater: "sp-pin-water border-[#1d6fa5] border-l-[3px] border-l-[#1d6fa5] text-[#12486b]",
  pinTown: "sp-pin-town border-[#9c6615] border-l-[3px] border-l-[#c58b2a]",
  pinHighlight: "sp-pin-highlight border-[#9a4a1e] border-l-[3px] border-l-[#c2632c]",
  pinCharacter: "sp-pin-character border-[#5b3d8a] border-l-[3px] border-l-[#7a56b3]",
  pinArchitecture: "sp-pin-architecture border-[#256b66] border-l-[3px] border-l-[#3a8f88]",
  pinRitual: "sp-pin-ritual border-[#8f2f4a] border-l-[3px] border-l-[#b44a68]",
  pinInscription: "sp-pin-inscription border-[#475569] border-l-[3px] border-l-[#64748b]",
  pinDetail: "sp-pin-detail border-[#6b5b2a] border-l-[3px] border-l-[#927d3a]",
  label: "block",
  likeDivider: "w-px self-stretch my-[1px] mx-1 bg-black/[0.14] shrink-0",
  likeSlot: "sp-like-slot inline-flex items-center px-[2px] shrink-0",
};

export default styles;
