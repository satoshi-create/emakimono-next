import { useState } from "react";

const CHECKLIST_SECTIONS = [
  {
    title: "Figma での下処理（目視作業）",
    items: [
      {
        id: "figma-trim-frame-1080",
        text: (
          <span className="block space-y-1">
            <strong className="text-slate-700">
              上下に余白がある場合（フレームでトリミング＆高さ統一）
            </strong>
            <ul className="m-0 pl-4 list-disc space-y-0.5 text-xs text-slate-600">
              <li>
                画像をすべて選択し、
                <kbd className="px-1 bg-slate-100 text-slate-700">
                  Ctrl + Alt + G
                </kbd>
                （Mac は{" "}
                <kbd className="px-1 bg-slate-100 text-slate-700">
                  Cmd + Option + G
                </kbd>
                ）でフレーム化する
              </li>
              <li>
                右側パネルの{" "}
                <code className="px-1 bg-slate-100 text-slate-700">
                  □ コンテンツを隠す
                </code>{" "}
                にチェックを入れる
              </li>
              <li>
                <kbd className="px-1 bg-slate-100 text-slate-700">Ctrl</kbd>
                （Mac は{" "}
                <kbd className="px-1 bg-slate-100 text-slate-700">Cmd</kbd>
                ）を押しながらフレームの上下の端をドラッグし、グレーの余白が隠れる位置まで縮める
              </li>
              <li>
                <kbd className="px-1 bg-slate-100 text-slate-700">K</kbd>{" "}
                を押して右パネルに拡大縮小（スケールツール）を表示し、高さを{" "}
                <strong>1080</strong> にする
              </li>
            </ul>
          </span>
        ),
      },
      {
        id: "figma-adjust-rectangle",
        text: (
          <span className="block space-y-1">
            <strong className="text-slate-700">
              色調・コントラストの一括調整（調整用長方形レイヤー）
            </strong>
            <ul className="m-0 pl-4 list-disc space-y-0.5 text-xs text-slate-600">
              <li>
                フレーム（
                <code className="px-1 bg-slate-100 text-slate-700">
                  Frame 1
                </code>{" "}
                等）の中で、同サイズの長方形（Rectangle）を作成し、レイヤーの最前面（全画像の上）に配置する
              </li>
              <li>
                コントラストを上げたい／色味を引き締めたい場合：塗りを黒{" "}
                <code className="px-1 bg-slate-100 text-slate-700">#000000</code>{" "}
                または白{" "}
                <code className="px-1 bg-slate-100 text-slate-700">#FFFFFF</code>
                （明るくしたいなら白、引き締めたいなら黒）にし、外観の描画モード（雫アイコン）を「オーバーレイ」または「ソフトライト」、不透明度を{" "}
                <strong>10%〜25%</strong> 程度で微調整する
              </li>
              <li>
                全体をシンプルに明るくしたい場合：塗りを白{" "}
                <code className="px-1 bg-slate-100 text-slate-700">#FFFFFF</code>
                、描画モードを「通常」（または「スクリーン」）、不透明度を{" "}
                <strong>10%〜20%</strong> 程度で微調整する
              </li>
            </ul>
          </span>
        ),
      },
    ],
  },
  {
    title: "Figma からの書き出し（4096px 制限対策）",
    items: [
      {
        id: "export-width",
        text: (
          <>
            横幅 <strong>4096px 未満</strong>
            のチャンク（見開き・シーン単位）に分けて書き出す（超えると強制リサイズで画質低下）
          </>
        ),
      },
      {
        id: "export-size",
        text: (
          <>
            Export サイズは <strong>1x</strong> ではなく{" "}
            <strong>1080h</strong> または <strong>1600h</strong>{" "}
            を指定する（縦横比維持・高画質）
          </>
        ),
      },
      {
        id: "export-format",
        text: "フォーマットは PNG（可逆圧縮）推奨",
      },
    ],
    supplement: (
      <div className="mt-2 rounded-none border border-slate-200 border-l-[3px] border-l-slate-400 bg-slate-50/90 px-3 py-2.5 text-xs text-slate-600 leading-[1.55]">
        <p className="m-0 mb-1.5 font-bold text-slate-700">おすすめのバランス</p>
        <ul className="m-0 pl-4 list-disc space-y-1">
          <li>
            <strong className="text-slate-700">1600px 高精細モード</strong>{" "}
            を使う場合、横幅があまり長くなりすぎるスライス（例：
            <code className="px-1 bg-slate-100 text-slate-700">2900×1080</code>{" "}
            → 1600px 化すると横幅が{" "}
            <code className="px-1 bg-slate-100 text-slate-700">4300px</code>{" "}
            超えになるもの）だけを <strong>2〜3分割</strong>{" "}
            して、1枚あたり <strong>幅 1500〜2500px 程度</strong>{" "}
            に収めるのが最もバランスが良いです。
          </li>
          <li>
            逆にすべての場面を細かく割りすぎると、
            <code className="px-1 bg-slate-100 text-slate-700">
              scroll_config.yaml
            </code>{" "}
            の管理や通信リクエスト数（HTTP リクエスト）が増えるため、
            <strong>「特に横長なコマだけ割る」</strong>
            くらいがちょうど快適です。
          </li>
        </ul>
      </div>
    ),
  },
  {
    title: "Figma での命名規則（Rename It）",
    items: [
      {
        id: "naming-format",
        text: (
          <>
            形式:{" "}
            <code className="px-1 bg-slate-100 text-slate-700">
              {"{scroll_id}_{NN}.png"}
            </code>
            （例:{" "}
            <code className="px-1 bg-slate-100 text-slate-700">
              burmese-royal-processions_01.png
            </code>
            ）
          </>
        ),
      },
      {
        id: "naming-padding",
        text: (
          <>
            必ず <strong>2桁のゼロ埋め</strong>（
            <code className="px-1 bg-slate-100 text-slate-700">01</code>〜
            <code className="px-1 bg-slate-100 text-slate-700">09</code>,{" "}
            <code className="px-1 bg-slate-100 text-slate-700">10</code>
            ）。スペースや記号（<strong>a</strong>, <strong>b</strong>,{" "}
            <strong>-1</strong> 等）は使わない
          </>
        ),
      },
      {
        id: "naming-rtl",
        text: (
          <>
            RTL（右から左）作品は、一番右端が <strong>_01</strong>{" "}
            になるよう Rename It 等で連番を振る
          </>
        ),
      },
    ],
  },
  {
    title: "この画面での仕上げ",
    items: [
      {
        id: "finish-drop",
        text: "下の「2. 連番画像 → 長尺元画像から自動スライス生成」にドロップし、境界線（黄色の縦枠等）でスライス",
      },
      {
        id: "finish-sync",
        text: (
          <>
            変換ログ（幅×高さ・KB）とプレビューを確認し、YAML の{" "}
            <code className="px-1 bg-slate-100 text-slate-700">
              range: [開始, 終了]
            </code>{" "}
            を設定して同期実行
          </>
        ),
      },
    ],
  },
];

export function SliceChecklistPanel() {
  const [checked, setChecked] = useState({});

  return (
    <details
      id="slice-checklist-panel"
      className="mb-5 border border-slate-200 rounded-none bg-white"
    >
      <summary className="cursor-pointer font-semibold text-[13px] text-slate-700 px-3 py-2">
        Step 1: Figma 加工・書き出し
      </summary>
      <div className="px-4 pt-2 pb-4 border-t border-slate-200">
        <ol className="m-0 p-0 list-none flex flex-col">
          {CHECKLIST_SECTIONS.map((section, sectionIndex) => (
            <li
              key={section.title}
              className="flex items-start gap-3 relative pb-4 last:pb-0"
            >
              {sectionIndex < CHECKLIST_SECTIONS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute left-[10px] top-6 bottom-0 w-px bg-slate-200"
                />
              ) : null}
              <span className="inline-flex items-center justify-center w-5 h-5 shrink-0 rounded-full bg-[#1e3a5f] text-white text-[11px] font-bold mt-0.5">
                {sectionIndex + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 mb-1.5 text-xs font-bold text-slate-700">
                  {section.title}
                </p>
                <ul className="m-0 p-0 list-none flex flex-col gap-1">
                  {section.items.map((item) => (
                    <li key={item.id}>
                      <label className="flex items-start gap-2 text-xs text-slate-600 leading-[1.5] cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-0.5 shrink-0"
                          checked={Boolean(checked[item.id])}
                          onChange={() =>
                            setChecked((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                        />
                        <span>{item.text}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                {"supplement" in section && section.supplement
                  ? section.supplement
                  : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}
