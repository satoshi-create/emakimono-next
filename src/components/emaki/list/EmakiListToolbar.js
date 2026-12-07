import styles from "@/styles/EmakiListToolbar.module.css";
import { useTranslation } from "next-i18next";

const EmakiListToolbar = ({
  sortBy,
  onSortChange,
  selectedType = "all",
  onTypeChange,
  typeOptions = [],
  selectedEra,
  onEraChange,
  eraOptions,
  workCount,
}) => {
  const { t } = useTranslation("common");

  return (
    <div
      className={styles.bar}
      role="group"
      aria-label={t("list.sortAndFilterAria")}
    >
      <label className={styles.field}>
        <span className={styles.label}>{t("list.sort")}</span>
        <select
          className={styles.select}
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label={t("list.sortOrderAria")}
        >
          <option value="newest">{t("list.newest")}</option>
          <option value="views">{t("list.byViews")}</option>
        </select>
      </label>

      {Array.isArray(typeOptions) && typeOptions.length > 1 && onTypeChange && (
        <label className={styles.field}>
          <span className={styles.label}>{t("list.format", "Format")}</span>
          <select
            className={styles.select}
            value={selectedType}
            onChange={(e) => onTypeChange(e.target.value)}
            aria-label={t("list.formatFilterAria", "Filter by format")}
          >
            <option value="all">{t("list.allFormats", "All formats")}</option>
            {typeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className={styles.field}>
        <span className={styles.label}>{t("list.era")}</span>
        <select
          className={styles.select}
          value={selectedEra}
          onChange={(e) => onEraChange(e.target.value)}
          aria-label={t("list.eraFilterAria")}
        >
          <option value="all">{t("list.allEras")}</option>
          {eraOptions.map((era) => (
            <option key={era} value={era}>
              {era}
            </option>
          ))}
        </select>
      </label>

      <span className={styles.count}>
        {t("list.workCount", { count: workCount })}
      </span>
    </div>
  );
};

export default EmakiListToolbar;
