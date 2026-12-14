import Link from "next/link";
import { faTrophy } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "@/styles/EmakiMetaBadges.module.css";

function BadgeShell({ href, className, style, children, truncate = false }) {
  const shellClass = truncate ? `${className} ${styles.truncate}` : className;
  const body = truncate ? (
    <span className={styles.badgeText}>{children}</span>
  ) : (
    children
  );
  if (href) {
    return (
      <Link href={href}>
        <a className={shellClass} style={style}>
          {body}
        </a>
      </Link>
    );
  }
  return (
    <span className={shellClass} style={style}>
      {body}
    </span>
  );
}

function TypeEraRank({
  typeLabel,
  typeHref,
  isByobu,
  eraLabel,
  eraHref,
  eraColorValue,
  rankLabel,
  rankHref,
  showRankIcon,
}) {
  return (
    <>
      {typeLabel ? (
        <BadgeShell
          href={typeHref}
          truncate
          className={`${styles.badge} ${
            isByobu ? styles.typeByobu : styles.typeEmaki
          }`}
        >
          {typeLabel}
        </BadgeShell>
      ) : null}
      {eraLabel ? (
        <BadgeShell
          href={eraHref}
          truncate
          className={`${styles.badge} ${
            eraColorValue ? styles.era : styles.eraMuted
          }`}
          style={
            eraColorValue
              ? {
                  backgroundColor: eraColorValue,
                  borderColor: eraColorValue,
                }
              : undefined
          }
        >
          {eraLabel}
        </BadgeShell>
      ) : null}
      {rankLabel ? (
        <BadgeShell href={rankHref} className={`${styles.badge} ${styles.rank}`}>
          {showRankIcon ? (
            <FontAwesomeIcon
              icon={faTrophy}
              className={styles.rankIcon}
              aria-hidden="true"
            />
          ) : null}
          {rankLabel}
        </BadgeShell>
      ) : null}
    </>
  );
}

/**
 * カード共通メタバッジ。
 * layout=single: 1行 / stacked: 上段(order/new/date) + 下段(type/era/rank)
 */
export default function EmakiMetaBadges({
  typeLabel,
  typeHref,
  isByobu = false,
  eraLabel,
  eraHref,
  eraColor: eraColorValue,
  rankLabel,
  rankHref,
  showRankIcon = false,
  dateLabel,
  orderLabel,
  newLabel,
  layout = "single",
  size = "md",
  className = "",
}) {
  const sizeClass = size === "sm" ? styles.sm : "";
  const typeEraRank = (
    <TypeEraRank
      typeLabel={typeLabel}
      typeHref={typeHref}
      isByobu={isByobu}
      eraLabel={eraLabel}
      eraHref={eraHref}
      eraColorValue={eraColorValue}
      rankLabel={rankLabel}
      rankHref={rankHref}
      showRankIcon={showRankIcon}
    />
  );

  if (layout === "stacked") {
    return (
      <div className={`${styles.stacked} ${sizeClass} ${className}`.trim()}>
        <div className={styles.row}>
          {orderLabel ? (
            <span className={`${styles.badge} ${styles.order}`}>{orderLabel}</span>
          ) : null}
          {newLabel ? (
            <span className={`${styles.badge} ${styles.new}`}>{newLabel}</span>
          ) : null}
          {dateLabel ? <span className={styles.date}>{dateLabel}</span> : null}
        </div>
        <div className={styles.row}>{typeEraRank}</div>
      </div>
    );
  }

  return (
    <div className={`${styles.row} ${sizeClass} ${className}`.trim()}>
      {orderLabel ? (
        <span className={`${styles.badge} ${styles.order}`}>{orderLabel}</span>
      ) : null}
      {newLabel ? (
        <span className={`${styles.badge} ${styles.new}`}>{newLabel}</span>
      ) : null}
      {typeEraRank}
      {dateLabel ? <span className={styles.date}>{dateLabel}</span> : null}
    </div>
  );
}
