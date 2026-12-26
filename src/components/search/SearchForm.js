import { AppContext } from "@/context/AppContext";
import styles from "@/components/search/searchFormStyles";
import { useContext } from "react";

const SearchForm = () => {
  const { setSearchKeyword } = useContext(AppContext);
  return (
    <section className={styles.container}>
      <label htmlFor="search-keyword">Search</label>
      <input
        id="search-keyword"
        className={styles.input}
        type="text"
        onInput={(e) => setSearchKeyword(e.currentTarget.value)}
        placeholder={"Input search keyword"}
      />
    </section>
  );
};

export default SearchForm;
