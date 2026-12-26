import styles from "@/components/emaki/navigation/emakiBreadcrumbsStyles";
import Link from "next/link";

const EmakiBreadcrumbs = ({
  nameA,
  nameAen,
  nameHub,
  nameHubPath,
  nameB,
  orientation,
}) => {
  return (
    <section
      className={`${orientation === "portrait" && styles.prt}  ${
        styles.container
      }`}
    >
      <div className={styles.breadcrumbs}>
        <Link href={"/"}>
          <a>home</a>
        </Link>

        {nameHub ? (
          <>
            <span>{">"}</span>
            <Link href={`/${nameHubPath}`}>{nameHub}</Link>
          </>
        ) : (
          nameA && (
            <>
              <span>{">"}</span>
              <Link href={`/${nameAen}`}>{nameA}</Link>
            </>
          )
        )}

        <span> {">"} </span>
        <p>{nameB}</p>
      </div>
    </section>
  );
};

export default EmakiBreadcrumbs;
