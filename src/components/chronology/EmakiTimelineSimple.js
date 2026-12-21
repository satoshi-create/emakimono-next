import EmakiTimelineChip from "@/components/chronology/EmakiTimelineChip";
import styles from "@/styles/EmakiTimelineSimple.module.css";
import { eraColor } from "@/utils/func";
import Link from "next/link";

/**
 * 簡易年表（さくっと見る）。
 * 時代ごとのまとめ文と「歴史 → 絵巻」の因果エントリを、縦フローで追える形にする。
 */
const EmakiTimelineSimple = ({ rows, liveSlugs, t, worksByEra = {} }) => {
  const comingSoon = t("timeline.comingSoon");
  const periodOrder = ["ancient", "medieval", "earlyModern", "modern"];
  const periodGroups = periodOrder
    .map((key) => ({
      key,
      label: t(`timeline.periodGroups.${key}`),
      eras: rows.filter((era) => era.periodGroup === key),
    }))
    .filter((group) => group.eras.length > 0);
  const ungroupedEras = rows.filter(
    (era) => !periodOrder.includes(era.periodGroup)
  );
  const navGroups = ungroupedEras.length
    ? [...periodGroups, { key: "other", label: "", eras: ungroupedEras }]
    : periodGroups;

  return (
    <div className={styles.container}>
      {rows.length > 1 && (
        <nav className={styles.toc} aria-label={t("timeline.eraJump")}>
          <h3>{t("timeline.eraJump")}</h3>
          <div className={styles.periodGroups}>
            {navGroups.map((group) => (
              <div key={group.key} className={styles.periodGroup}>
                {group.label && (
                  <p className={styles.periodLabel}>{group.label}</p>
                )}
                <ul className={styles.tocList}>
                  {group.eras.map((era) => (
                    <li key={era.eraen || era.era} className={styles.tocItem}>
                      <a href={`#simple-${era.eraen}`} className={styles.tocLink}>
                        <span
                          className={styles.dot}
                          style={{ background: eraColor(era.era) }}
                        />
                        {era.era}
                      </a>
                      {Array.isArray(era.regionTags) &&
                        era.regionTags.length > 0 && (
                          <span className={styles.regionTags}>
                            {era.regionTags.map((tag) => (
                              <span key={tag} className={styles.regionTag}>
                                {t(`timeline.regionTags.${tag}`)}
                              </span>
                            ))}
                          </span>
                        )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      )}
      {rows.map((era, i) => {
        const nextEra = rows[i + 1];
        const color = eraColor(era.era);
        const eraWorks = worksByEra[era.eraen] || [];
        return (
          <section key={era.eraen} id={`simple-${era.eraen}`} className={styles.eraCard}>
            <header className={styles.eraHeader}>
              <span className={styles.eraBadge} style={{ background: color }}>
                {era.era}
              </span>
              <span className={styles.eraPeriod}>{era.period}</span>
            </header>
            {eraWorks.length > 0 && (
              <ul className={styles.workList}>
                {eraWorks.map((work) => (
                  <li key={work.titleen}>
                    <EmakiTimelineChip
                      link={work}
                      liveSlugs={liveSlugs}
                      comingSoon={comingSoon}
                    />
                  </li>
                ))}
              </ul>
            )}
            <p className={styles.eraCatch}>{era.catch}</p>
            {era.worldEvent && (
              <p className={styles.worldEvent}>
                <span className={styles.worldEventLabel}>
                  {t("timeline.worldEventLabel")}
                </span>
                <span>{era.worldEvent}</span>
              </p>
            )}
            {Array.isArray(era.keywords) && era.keywords.length > 0 && (
              <ul className={styles.keywordList}>
                {era.keywords.map((kw, k) => (
                  <li key={k} className={styles.keyword}>
                    {kw}
                  </li>
                ))}
              </ul>
            )}
            <ol className={styles.timeline}>
              {era.entries.map((entry, j) => (
                <li key={j} className={styles.entry}>
                  <span className={styles.entryLine} style={{ background: color }} />
                  <span className={styles.entryDot} style={{ background: color }} />
                  <div className={styles.entryBody}>
                    <div className={styles.entryTitle}>
                      <span className={styles.entryYear}>{entry.year}</span>
                      <h3 className={styles.entryEvent}>{entry.event}</h3>
                    </div>
                    <p className={styles.entryStory}>{entry.story}</p>
                    {Array.isArray(entry.emaki) && entry.emaki.length > 0 && (
                      <ul className={styles.emakiList}>
                        {entry.emaki.map((link, k) => (
                          <li key={k}>
                            <EmakiTimelineChip
                              link={link}
                              liveSlugs={liveSlugs}
                              comingSoon={comingSoon}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            {nextEra && (
              <Link href={`#simple-${nextEra.eraen}`}>
                <a className={styles.nextEra}>
                  {t("timeline.nextEra", { era: nextEra.era })}
                  <span aria-hidden>→</span>
                </a>
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
};

export default EmakiTimelineSimple;
