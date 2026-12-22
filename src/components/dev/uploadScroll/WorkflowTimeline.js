const WORKFLOW_STEPS = [
  {
    step: 1,
    title: "Figma 加工・書き出し",
    sub: "4096px未満 / 1080h・1600h / _01連番",
    targetId: "slice-checklist-panel",
    openDetailsId: "slice-checklist-panel",
  },
  {
    step: 2,
    title: "連番画像・自動スライス生成",
    sub: "長尺画像ドロップ・境界線分割",
    targetId: "auto-slice-panel",
    openDetailsId: "auto-slice-panel",
  },
  {
    step: 3,
    title: "scroll_config.yaml 作成・確認",
    sub: "range指定・Preflight OK",
    targetId: "yaml-config-section",
  },
  {
    step: 4,
    title: "同期実行",
    sub: "ローカル確認 → R2本番",
    targetId: "sync-actions-section",
  },
];

function scrollToSection(id) {
  if (typeof document === "undefined" || !id) return;
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function WorkflowTimeline() {
  const handleStepClick = (stepItem) => {
    if (stepItem.openDetailsId) {
      const details = document.getElementById(stepItem.openDetailsId);
      if (details && details.tagName === "DETAILS") {
        details.open = true;
      }
    }
    scrollToSection(stepItem.targetId);
  };

  return (
    <nav
      aria-label="作業フロー"
      className="mb-5 border border-slate-200 rounded-none bg-white p-4"
    >
      <p className="m-0 mb-3 text-[13px] font-bold text-slate-700">
        作業フロー（Step 1〜4）
      </p>
      <div className="flex flex-col md:flex-row md:items-stretch gap-2">
        {WORKFLOW_STEPS.map((stepItem, index) => (
          <div
            key={stepItem.step}
            className="flex flex-col md:flex-row md:items-center md:flex-1 gap-2 min-w-0"
          >
            <button
              type="button"
              onClick={() => handleStepClick(stepItem)}
              className="flex-1 min-w-0 text-left border border-slate-200 rounded-none bg-slate-50 hover:bg-slate-100 cursor-pointer px-3 py-2.5"
            >
              <span className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-5 h-5 shrink-0 rounded-full bg-[#1e3a5f] text-white text-[11px] font-bold">
                  {stepItem.step}
                </span>
                <span className="text-[13px] font-bold text-slate-700 truncate">
                  Step {stepItem.step}: {stepItem.title}
                </span>
              </span>
              <span className="block mt-1 text-[11px] text-slate-500 leading-[1.4]">
                {stepItem.sub}
              </span>
            </button>
            {index < WORKFLOW_STEPS.length - 1 ? (
              <span
                aria-hidden="true"
                className="hidden md:inline-block shrink-0 text-slate-400 text-sm"
              >
                →
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </nav>
  );
}
