import LazyImage from "@/components/emaki/viewer/LazyImage";
import { AppContext } from "@/context/AppContext";
import styles from "@/components/emaki/viewer/emakiImageStyles";
import { useContext } from "react";

const EmakiImage = ({
  item: { config, index, navIndex, uniqueIndex },
  item,
  isPlayMode,
  sceneIndex,
  emakiId,
  isByobu,
}) => {
  const { scrollDialog } = useContext(AppContext);

  return (
    <div
      className={`section ${styles.emakiimage}`}
      style={{ width: "100%", height: "100%" }}
      ref={navIndex === index ? scrollDialog : null}
    >
      <LazyImage
        src={item}
        alt={item.name}
        width={item.srcWidth}
        height={item.srcHeight}
        config={config}
        uniqueIndex={uniqueIndex}
        navIndex={navIndex}
        sceneIndex={sceneIndex}
        isPlayMode={isPlayMode}
        emakiId={emakiId}
        isByobu={isByobu}
      />
    </div>
  );
};

export default EmakiImage;
