import SiteHeaderControls from "@/components/layout/SiteHeaderControls";
import NavLinks from "@/components/navigation/NavLinks";
import { AppContext } from "@/context/AppContext";
import styles from "@/components/layout/headerStyles";
import { useContext, useEffect } from "react";

const Header = ({ slug, fixed }) => {
  const { closeSidebar, stickyClass = "" } = useContext(AppContext) ?? {};

  useEffect(() => {
    if (typeof window === "undefined" || !closeSidebar) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const handleChange = (e) => {
      if (e.matches) closeSidebar();
    };
    if (mq.matches) closeSidebar();
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [closeSidebar]);

  return (
    <header
      className={`${styles.header} section-grid ${
        fixed && styles[stickyClass]
      }`}
      style={{ padding: "1rem 0px .5rem 0" }}
    >
      <SiteHeaderControls
        styles={styles}
        showDevLink
        homeLinkPrefetch={false}
        menuIconVariant="feather"
        mobileToolbarVariant="mobileToolbar"
        contactBtnVariant="contactbtn"
        socialWrapper="div"
        searchUsesSearchDesktopClass
      />
      <NavLinks />
    </header>
  );
};

export default Header;