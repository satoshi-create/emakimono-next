import styles from "@/styles/EmakiListToolbar.module.css";

const EmakiListToolbar = ({
  sortBy,
  onSortChange,
  selectedEra,
  onEraChange,
  eraOptions,
  isEn,
  workCount,
}) => (
  <div
    className={styles.bar}
    role="group"
    aria-label={isEn ? "Sort and filter emaki list" : "絵巻一覧の並べ替えと絞り込み"}
  >
    <label className={styles.field}>
      <span className={styles.label}>{isEn ? "Sort" : "並べ替え"}</span>
      <select
        className={styles.select}
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value)}
        aria-label={isEn ? "Sort order" : "並べ替え順"}
      >
        <option value="newest">{isEn ? "Newest" : "新着順"}</option>
        <option value="views">{isEn ? "By views" : "鑑賞数順"}</option>
      </select>
    </label>
    <label className={styles.field}>
      <span className={styles.label}>{isEn ? "Era" : "時代"}</span>
      <select
        className={styles.select}
        value={selectedEra}
        onChange={(e) => onEraChange(e.target.value)}
        aria-label={isEn ? "Era filter" : "時代で絞り込み"}
      >
        <option value="all">{isEn ? "All eras" : "すべて"}</option>
        {eraOptions.map((era) => (
          <option key={era} value={era}>
            {era}
          </option>
        ))}
      </select>
    </label>
    <span className={styles.count}>
      {isEn ? `${workCount} works` : `${workCount}件`}
    </span>
  </div>
);

export default EmakiListToolbar;