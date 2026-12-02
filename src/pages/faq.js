import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Head from "@/components/meta/Meta";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import CardA from "@/components/ui/CardA";
import Title from "@/components/ui/Title";
import {
  buildFaqJsonLd,
  getFaqItems,
  getFaqMeta,
  getGuideSections,
  getLinkedHubs,
  getRelatedContent,
  resolveFaqLocale,
} from "@/data/faq/emakiFaq";
import styles from "@/styles/FaqPage.module.css";
import Link from "next/link";
import { useRouter } from "next/router";
import emakisData from "@/data/scroll-metadata";
import { removeNestedEmakisObj } from "@/utils/emakiList";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";

const GuideSectionIcon = ({ kind }) => {
  if (kind === "crown") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path
          d="M4 18h16v2H4v-2Zm2-8 3 5 3-7 3 7 3-5 2 8H6l0-8Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (kind === "compare") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path
          d="M4 6h7v12H4V6Zm9 0h7v12h-7V6Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M6 4h12a2 2 0 0 1 2 2v14l-4-2-4 2-4-2-4 2V6a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const matchEmakisForTargets = (emakis, targets) => {
  if (!targets?.length) return [];
  const picked = [];
  const seen = new Set();
  for (const key of targets) {
    const needle = String(key).toLowerCase();
    const hit = emakis.find((item) => {
      const slug = (item?.titleen || "").toLowerCase();
      const title = (item?.title || "").toLowerCase();
      const titleEn = (item?.titleen || "").toLowerCase();
      const edition = (item?.edition || "").toLowerCase();
      const titleKeyword =
        edition.length > 0 && needle.includes(edition)
          ? needle.replace(edition, "").trim()
          : "";
      return (
        slug === needle ||
        slug.includes(needle) ||
        needle.includes(slug) ||
        title.includes(needle) ||
        titleEn.includes(needle) ||
        edition === needle ||
        (titleKeyword.length > 0 && title.includes(titleKeyword))
      );
    });
    if (hit?.titleen && !seen.has(hit.titleen)) {
      seen.add(hit.titleen);
      picked.push(hit);
    }
  }
  return picked;
};

const FaqPage = ({ sectionEmakis = {} }) => {
  const { locale } = useRouter();
  const faqLocale = resolveFaqLocale(locale);
  const meta = getFaqMeta(faqLocale);
  const guides = getGuideSections(faqLocale);
  const hubs = getLinkedHubs(faqLocale);
  const related = getRelatedContent(faqLocale);
  const items = getFaqItems(faqLocale);
  const jsonLd = buildFaqJsonLd(items);

  return (
    <>
      <Head
        pagetitle={meta.pagetitle}
        pageDesc={meta.pageDesc}
        jsonLd={jsonLd}
      />
      <Header fixed={false} />
      <Breadcrumbs name={meta.breadcrumb} />
      <section className="section-grid section-padding">
        <div className={styles.heroWrap}>
          <div className={styles.hero}>
            <Title sectiontitle={meta.heroTitle} />
            <p className={styles.lead}>{meta.heroLead}</p>
          </div>
          <details className={styles.tocDetails}>
            <summary
              className={styles.tocSummary}
              aria-label={meta.tocOpenLabel}
              title={meta.tocToggleLabel}
            >
              <svg
                className={styles.tocListIcon}
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 6h14M5 12h14M5 18h10"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </summary>
            <nav className={styles.tocPanel} aria-label={meta.tocLabel}>
              <ul className={styles.tocList}>
                <li>
                  <a href="#guide">{meta.guideHeading}</a>
                </li>
                {guides.map((block) => (
                  <li key={block.id}>
                    <a href={`#guide-${block.id}`}>{block.title}</a>
                  </li>
                ))}
                <li>
                  <a href="#hubs">{meta.hubsHeading}</a>
                </li>
                <li>
                  <a href="#related">{meta.relatedHeading}</a>
                </li>
                <li>
                  <a href="#faq">{meta.faqHeading}</a>
                </li>
              </ul>
            </nav>
          </details>
        </div>

        <h2 className={styles.sectionHeading} id="guide">
          {meta.guideHeading}
        </h2>
        <div className={styles.guideStack}>
          {guides.map((block) => (
            <article
              key={block.id}
              id={`guide-${block.id}`}
              className={styles.guideCard}
            >
              <h3 className={styles.guideTitle}>
                <span className={styles.guideIconBadge}>
                  <GuideSectionIcon kind={block.icon} />
                </span>
                {block.title}
              </h3>
              <div className={styles.guideParagraphs}>
                {block.paragraphs.map((text) => (
                  <p key={text.slice(0, 24)}>{text}</p>
                ))}
              </div>
              {sectionEmakis[block.id]?.length > 0 ? (
                <div className={styles.embeddedCardGrid}>
                  <CardA
                    emakis={sectionEmakis[block.id]}
                    columns="two"
                    listChrome="contentOnly"
                    defaultViewMode="list"
                    hideToolbar
                  />
                </div>
              ) : null}
            </article>
          ))}
        </div>

        <h2 className={styles.sectionHeading} id="hubs">
          {meta.hubsHeading}
        </h2>
        <div className={styles.hubGrid}>
          {hubs.map((hub) => (
            <Link key={hub.id} href={hub.href}>
              <a className={styles.hubCard}>
                <h3>{hub.title}</h3>
                <p className={styles.hubVolume}>{hub.volumeNote}</p>
                <p className={styles.hubDesc}>{hub.description}</p>
              </a>
            </Link>
          ))}
        </div>
        <p className={styles.hubsMore}>
          <Link href={meta.hubsCtaHref}>
            <a className={styles.hubsMoreLink}>{meta.hubsCtaLabel}</a>
          </Link>
        </p>

        <h2 className={styles.sectionHeading} id="related">
          {meta.relatedHeading}
        </h2>
        <div className={styles.relatedGrid}>
          {related.map((card) => (
            <Link key={card.id} href={card.href}>
              <a className={styles.relatedCard}>
                <h3>{card.title}</h3>
                <p className={styles.relatedDesc}>{card.description}</p>
              </a>
            </Link>
          ))}
        </div>

        <h2 className={styles.sectionHeading} id="faq">
          {meta.faqHeading}
        </h2>
        <div className={styles.faqList}>
          {items.map((item, index) => (
            <details
              key={item.id}
              id={item.id}
              className={styles.faqItem}
              open={index < 2}
            >
              <summary>{item.question}</summary>
              <div className={styles.faqBody}>
                <p>{item.answer}</p>
                {item.relatedLinks?.length > 0 && (
                  <div className={styles.faqRelated}>
                    {item.relatedLinks.map((link) => (
                      <Link key={link.href} href={link.href}>
                        <a className={styles.pill}>{link.label}</a>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>

        <div className={styles.cta}>
          <p>{meta.ctaLabel}</p>
          <Link href={meta.ctaHref}>
            <a>{meta.ctaLabel}</a>
          </Link>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default FaqPage;

export const getStaticProps = async ({ locale }) => {
  const faqLocale = resolveFaqLocale(locale);
  const flattenedEmakis = emakisData.map((item) => removeNestedEmakisObj(item));
  const guides = getGuideSections(faqLocale);
  const sectionEmakis = {};
  for (const block of guides) {
    sectionEmakis[block.id] = matchEmakisForTargets(
      flattenedEmakis,
      block.targetSlugs || []
    );
  }

  return {
    props: {
      sectionEmakis,
      ...(await serverSideTranslations(locale, ["common"])),
    },
  };
};