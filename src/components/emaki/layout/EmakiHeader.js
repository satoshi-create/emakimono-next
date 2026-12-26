import SiteHeaderControls from "@/components/layout/SiteHeaderControls";
import styles from "@/components/emaki/layout/emakiPageHeaderStyles";

const EmakiHeader = () => {
  return (
    <header className={`${styles.header} emaki-page-landscape-grid`}>
      <SiteHeaderControls
        styles={styles}
        showDevLink={false}
        homeLinkPrefetch
        menuIconVariant="fontawesome"
        mobileToolbarVariant="langMobile"
        contactBtnVariant="linkedbtn"
        socialWrapper="span"
        searchUsesSearchDesktopClass={false}
      />
    </header>
  );
};

export default EmakiHeader;