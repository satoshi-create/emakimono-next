import { resolveRotatingThumb } from "@/data/thumbRotationConfig";
import { removeNestedEmakisObj, useLocaleData } from "@/utils/func";

const ExtractingListData = () => {
  const { t: data } = useLocaleData();
  const removeNestedArrayObj = data.map((item) => {
    const { thumb, thumbObjectPosition } = resolveRotatingThumb(item);
    const flattened = removeNestedEmakisObj(item);
    return {
      ...flattened,
      thumb,
      thumbObjectPosition,
    };
  });

  return removeNestedArrayObj;
};

export default ExtractingListData;
