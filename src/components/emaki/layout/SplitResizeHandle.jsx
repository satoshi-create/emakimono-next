export function SplitResizeHandle({ handleProps, isDragging }) {
  const {
    onTouchStart,
    onTouchMove,
    ...restHandleProps
  } = handleProps ?? {};

  return (
    <div className="relative z-[70] h-5 w-full shrink-0 bg-[var(--bar-bg,#fffcf6)]">
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="絵巻と解説の表示比率を調整（タップで切り替え）"
        tabIndex={0}
        {...restHandleProps}
        onTouchStart={(e) => {
          e.stopPropagation();
          onTouchStart?.(e);
        }}
        onTouchMove={(e) => {
          e.stopPropagation();
          onTouchMove?.(e);
        }}
        className="absolute inset-x-0 top-1/2 flex h-6 w-full -translate-y-1/2 cursor-row-resize touch-none select-none items-center justify-center bg-transparent"
      >
        <span
          className={`h-1.5 w-11 rounded-full shadow-sm ring-1 ring-white/70 transition-colors duration-150 ${
            isDragging ? "bg-[var(--clr-accent,#d97757)]" : "bg-black/35"
          }`}
        />
      </div>
    </div>
  );
}
