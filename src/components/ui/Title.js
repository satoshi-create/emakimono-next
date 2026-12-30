import styles from "@/components/ui/titleStyles";

const Title = ({ sectiontitle, as: Heading = "h2" }) => {
  return (
    <div className={styles.title}>
      {/* <h3>{sectiontitleen}</h3> */}
      <Heading>{sectiontitle}</Heading>
    </div>
  );
};

export default Title;
