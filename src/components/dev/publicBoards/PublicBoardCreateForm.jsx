import Link from "next/link";
import { hubLabel } from "@/libs/dev/publicBoards/hubLabel";
import {
  cardStyle,
  cardTitleStyle,
  errorStyle,
  inputStyle,
  labelStyle,
  linkButtonStyle,
  textareaStyle,
} from "@/components/dev/publicBoards/publicBoardsStyles";

export function PublicBoardCreateForm({
  error,
  submitting,
  allHubs,
  createForm,
  onSubmit,
}) {
  const {
    title,
    setTitle,
    titleEn,
    setTitleEn,
    description,
    setDescription,
    odaiPrompt,
    setOdaiPrompt,
    odaiMode,
    setOdaiMode,
    odaiOnePerUser,
    setOdaiOnePerUser,
    relatedHubSlugs,
    hubPick,
    setHubPick,
    addRelatedHub,
    removeRelatedHub,
  } = createForm;

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>新規作成</h2>
      {error ? <p style={errorStyle}>{error}</p> : null}
      <form onSubmit={onSubmit}>
        <label style={labelStyle} htmlFor="board-title">
          テーマ名（必須・80文字まで）
        </label>
        <input
          id="board-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          required
          style={inputStyle}
          placeholder="例: 春の絵巻コラージュ"
        />
        <label style={labelStyle} htmlFor="board-title-en">
          英語タイトル（任意・LinkedPublicBoards の en 表示用）
        </label>
        <input
          id="board-title-en"
          type="text"
          value={titleEn}
          onChange={(e) => setTitleEn(e.target.value)}
          maxLength={120}
          style={inputStyle}
          placeholder="e.g. Animals in Emaki"
        />
        <label style={labelStyle} htmlFor="board-odai-prompt">
          お題ミッション（任意・120文字まで）
        </label>
        <input
          id="board-odai-prompt"
          type="text"
          value={odaiPrompt}
          onChange={(e) => setOdaiPrompt(e.target.value)}
          maxLength={120}
          style={inputStyle}
          placeholder="例: 一番楽しそうに宴をしている場面を3枚切り抜こう！"
        />
        <div>
          <label style={labelStyle} htmlFor="board-odai-mode">
            遊び方ルール
          </label>
          <select
            id="board-odai-mode"
            value={odaiMode}
            onChange={(e) => setOdaiMode(e.target.value)}
            style={inputStyle}
          >
            <option value="coop">協力コレクション（みんなで目標達成）</option>
            <option value="utaawase">歌合（左右対決・一首詠み）</option>
            <option value="unique">かぶり禁止（通な名場面発掘）</option>
          </select>
        </div>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.88rem",
            fontWeight: 600,
            marginBottom: "0.9rem",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={odaiOnePerUser}
            onChange={(e) => setOdaiOnePerUser(e.target.checked)}
          />
          お一人様1枚までに制限する（同じユーザーからの複数投稿をブロック）
        </label>
        <label style={labelStyle} htmlFor="board-description">
          テーマの補足説明（任意・200文字まで）
        </label>
        <textarea
          id="board-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
          style={textareaStyle}
          placeholder="参加者向けの補足説明"
        />
        <label style={labelStyle} htmlFor="board-related-hub">
          関連ハブ（任意・複数可）
        </label>
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            alignItems: "center",
            marginBottom: "0.65rem",
          }}
        >
          <select
            id="board-related-hub"
            value={hubPick}
            onChange={(e) => setHubPick(e.target.value)}
            style={{ ...inputStyle, marginBottom: 0, flex: "1 1 200px" }}
          >
            <option value="">ハブを選択…</option>
            {allHubs
              .filter((hub) => hub.slug && !relatedHubSlugs.includes(hub.slug))
              .map((hub) => (
                <option key={hub.slug} value={hub.slug}>
                  {hubLabel(hub)} ({hub.slug})
                </option>
              ))}
          </select>
          <button
            type="button"
            style={{
              ...linkButtonStyle,
              padding: "8px 14px",
              fontSize: "0.85rem",
            }}
            disabled={!hubPick}
            onClick={addRelatedHub}
          >
            追加
          </button>
        </div>
        {relatedHubSlugs.length > 0 ? (
          <ul
            style={{
              listStyle: "none",
              margin: "0 0 0.85rem",
              padding: 0,
              display: "flex",
              flexWrap: "wrap",
              gap: "0.4rem",
            }}
          >
            {relatedHubSlugs.map((slug) => {
              const hub = allHubs.find((h) => h.slug === slug);
              return (
                <li key={slug}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      padding: "4px 8px",
                      background: "#eef2ff",
                      border: "1px solid #c7d2fe",
                      borderRadius: "6px",
                      fontSize: "0.82rem",
                    }}
                  >
                    {hub ? (
                      <Link href={hub.path || `/hub/${slug}`}>
                        <a
                          style={{
                            color: "#1e40af",
                            textDecoration: "none",
                          }}
                        >
                          {hubLabel(hub)}
                        </a>
                      </Link>
                    ) : (
                      <span>{slug}</span>
                    )}
                    <button
                      type="button"
                      aria-label={`${slug} を外す`}
                      onClick={() => removeRelatedHub(slug)}
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        padding: "0 2px",
                        fontSize: "0.9rem",
                        lineHeight: 1,
                        color: "#64748b",
                      }}
                    >
                      ×
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
        <button type="submit" style={linkButtonStyle} disabled={submitting}>
          {submitting ? "作成中…" : "お題公開ボードを作成"}
        </button>
      </form>
    </section>
  );
}